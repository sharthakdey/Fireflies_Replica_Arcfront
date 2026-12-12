from contextlib import asynccontextmanager
from os import getenv

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, engine, get_db
from .models import Meeting, Participant
from .notebook import MeetingDraft, NotebookMeeting, NotebookMetadata, notebook_meeting, save_meeting
from .schemas import DashboardStats
from .seed import seed
from .tasks import router as task_router

@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed()
    yield

app = FastAPI(title="Meetly API", version="0.1.0", lifespan=lifespan)
app.include_router(task_router)
origins = getenv("MEETLY_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
app.add_middleware(
    CORSMiddleware, allow_origins=[origin.strip() for origin in origins.split(",")],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}

@app.get("/api/meetings", response_model=list[NotebookMeeting])
def list_meetings(search: str = Query(default=""), participant: str = Query(default=""), sort: str = Query(default="recent"), db: Session = Depends(get_db)):
    query = (select(Meeting, NotebookMetadata)
        .outerjoin(NotebookMetadata, NotebookMetadata.meeting_id == Meeting.id)
        .options(selectinload(Meeting.participants)))
    if search:
        query = query.where(or_(Meeting.title.ilike(f"%{search}%"), Meeting.summary.ilike(f"%{search}%")))
    if participant:
        query = query.where(Meeting.participants.any(Participant.name.ilike(f"%{participant}%")))
    order = Meeting.meeting_date.asc() if sort == "oldest" else Meeting.meeting_date.desc()
    return [notebook_meeting(meeting, metadata) for meeting, metadata in db.execute(query.order_by(order, Meeting.id.desc()))]


@app.post("/api/meetings", status_code=201, response_model=NotebookMeeting)
def create_meeting(draft: MeetingDraft, db: Session = Depends(get_db)):
    return save_meeting(db, draft)

@app.get("/api/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    meetings = db.query(Meeting).all()
    return DashboardStats(total_meetings=len(meetings), total_duration_seconds=sum(m.duration_seconds for m in meetings), total_participants=db.query(func.count(Participant.id)).scalar() or 0)

