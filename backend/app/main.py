from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, engine, get_db
from .models import Meeting, Participant
from .schemas import DashboardStats, MeetingResponse
from .seed import seed

@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed()
    yield

app = FastAPI(title="Meetly API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@app.get("/api/meetings", response_model=list[MeetingResponse])
def list_meetings(search: str = Query(default=""), participant: str = Query(default=""), sort: str = Query(default="recent"), db: Session = Depends(get_db)):
    query = select(Meeting).options(selectinload(Meeting.participants))
    if search:
        query = query.where(or_(Meeting.title.ilike(f"%{search}%"), Meeting.summary.ilike(f"%{search}%")))
    if participant:
        query = query.join(Meeting.participants).where(Participant.name.ilike(f"%{participant}%"))
    query = query.order_by(Meeting.meeting_date.asc() if sort == "oldest" else Meeting.meeting_date.desc())
    return db.scalars(query).unique().all()

@app.get("/api/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    meetings = db.query(Meeting).all()
    return DashboardStats(total_meetings=len(meetings), total_duration_seconds=sum(m.duration_seconds for m in meetings), total_participants=db.query(func.count(Participant.id)).scalar() or 0)

