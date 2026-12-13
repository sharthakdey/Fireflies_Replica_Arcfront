from contextlib import asynccontextmanager
from os import getenv
from typing import Optional

from dotenv import load_dotenv
load_dotenv()  # loads backend/.env into os.environ

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, engine, get_db
from .models import ActionItem, Meeting, Participant, Topic, TranscriptLine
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


# ── Meeting detail ─────────────────────────────────────────────────────────────

class TranscriptLineOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int; speaker_name: str; text: str; start_seconds: float; end_seconds: float

class ActionItemOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int; text: str; assignee: Optional[str]; completed: bool

class TopicOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int; title: str; start_seconds: float

class ParticipantOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int; name: str; email: Optional[str] = None

class MeetingDetailOut(BaseModel):
    model_config = {"from_attributes": True}
    id: int; title: str; meeting_date: str; duration_seconds: int
    summary: str; overview: str; audio_url: Optional[str]
    participants: list[ParticipantOut]
    transcript_lines: list[TranscriptLineOut]
    action_items: list[ActionItemOut]
    topics: list[TopicOut]

    @classmethod
    def from_orm_meeting(cls, m: Meeting) -> "MeetingDetailOut":
        return cls(
            id=m.id, title=m.title,
            meeting_date=m.meeting_date.isoformat(),
            duration_seconds=m.duration_seconds,
            summary=m.summary or "", overview=m.overview or "",
            audio_url=m.audio_url,
            participants=[ParticipantOut.model_validate(p) for p in m.participants],
            transcript_lines=[TranscriptLineOut.model_validate(l) for l in m.transcript_lines],
            action_items=[ActionItemOut.model_validate(a) for a in m.action_items],
            topics=[TopicOut.model_validate(t) for t in m.topics],
        )

@app.get("/api/meetings/{meeting_id}")
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    m = db.scalar(
        select(Meeting)
        .where(Meeting.id == meeting_id)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.transcript_lines),
            selectinload(Meeting.action_items),
            selectinload(Meeting.topics),
        )
    )
    if m is None:
        raise HTTPException(404, "Meeting not found")
    return MeetingDetailOut.from_orm_meeting(m)

@app.delete("/api/meetings/{meeting_id}", status_code=204)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)):
    m = db.get(Meeting, meeting_id)
    if m is None:
        raise HTTPException(404, "Meeting not found")
    db.delete(m)
    db.commit()
    return Response(status_code=204)


# ── Edit meeting ───────────────────────────────────────────────────────────────

class MeetingEditBody(BaseModel):
    title: Optional[str] = None
    meeting_date: Optional[str] = None
    duration_seconds: Optional[int] = None
    summary: Optional[str] = None
    overview: Optional[str] = None
    participant_names: Optional[list[str]] = None

@app.put("/api/meetings/{meeting_id}", response_model=NotebookMeeting)
def edit_meeting(meeting_id: int, body: MeetingEditBody, db: Session = Depends(get_db)):
    m = db.scalar(select(Meeting).where(Meeting.id == meeting_id).options(selectinload(Meeting.participants)))
    if m is None:
        raise HTTPException(404, "Meeting not found")
    if body.title is not None:
        m.title = body.title.strip()
    if body.meeting_date is not None:
        from datetime import datetime as dt
        m.meeting_date = dt.fromisoformat(body.meeting_date.replace("Z", ""))
    if body.duration_seconds is not None:
        m.duration_seconds = body.duration_seconds
    if body.summary is not None:
        m.summary = body.summary.strip()
    if body.overview is not None:
        m.overview = body.overview.strip()
    if body.participant_names is not None:
        from sqlalchemy.dialects.sqlite import insert as sqlite_insert
        names = list(dict.fromkeys(n.strip() for n in body.participant_names if n.strip()))
        if names:
            db.execute(sqlite_insert(Participant).values([{"name": n} for n in names]).on_conflict_do_nothing(index_elements=[Participant.name]))
        people = list(db.scalars(select(Participant).where(Participant.name.in_(names)))) if names else []
        m.participants = people
    db.commit()
    db.refresh(m)
    meta = db.scalar(select(NotebookMetadata).where(NotebookMetadata.meeting_id == meeting_id))
    return notebook_meeting(m, meta)


# ── Transcript upload/paste ────────────────────────────────────────────────────

class TranscriptLineIn(BaseModel):
    speaker_name: str
    text: str
    start_seconds: float = 0.0
    end_seconds: float = 0.0

class TranscriptUploadBody(BaseModel):
    lines: list[TranscriptLineIn]
    replace: bool = True  # if True, delete existing lines first

@app.post("/api/meetings/{meeting_id}/transcript", status_code=201)
def upload_transcript(meeting_id: int, body: TranscriptUploadBody, db: Session = Depends(get_db)):
    if db.get(Meeting, meeting_id) is None:
        raise HTTPException(404, "Meeting not found")
    if body.replace:
        db.query(TranscriptLine).filter(TranscriptLine.meeting_id == meeting_id).delete()
    for line in body.lines:
        db.add(TranscriptLine(
            meeting_id=meeting_id,
            speaker_name=line.speaker_name.strip() or "Speaker",
            text=line.text.strip(),
            start_seconds=line.start_seconds,
            end_seconds=line.end_seconds,
        ))
    db.commit()
    return {"saved": len(body.lines)}


# ── Action items ───────────────────────────────────────────────────────────────

class ActionItemCreate(BaseModel):
    text: str
    assignee: Optional[str] = None

class ActionItemPatch(BaseModel):
    text: Optional[str] = None
    assignee: Optional[str] = None
    completed: Optional[bool] = None

@app.post("/api/meetings/{meeting_id}/action-items", response_model=ActionItemOut, status_code=201)
def create_action_item(meeting_id: int, body: ActionItemCreate, db: Session = Depends(get_db)):
    if db.get(Meeting, meeting_id) is None:
        raise HTTPException(404, "Meeting not found")
    item = ActionItem(meeting_id=meeting_id, text=body.text.strip(), assignee=body.assignee)
    db.add(item); db.commit(); db.refresh(item)
    return item

@app.patch("/api/meetings/{meeting_id}/action-items/{item_id}", response_model=ActionItemOut)
def patch_action_item(meeting_id: int, item_id: int, body: ActionItemPatch, db: Session = Depends(get_db)):
    item = db.scalar(select(ActionItem).where(ActionItem.id == item_id, ActionItem.meeting_id == meeting_id))
    if item is None:
        raise HTTPException(404, "Action item not found")
    if body.text is not None: item.text = body.text.strip()
    if body.assignee is not None: item.assignee = body.assignee
    if body.completed is not None: item.completed = body.completed
    db.commit(); db.refresh(item)
    return item

@app.delete("/api/meetings/{meeting_id}/action-items/{item_id}", status_code=204)
def delete_action_item(meeting_id: int, item_id: int, db: Session = Depends(get_db)):
    item = db.scalar(select(ActionItem).where(ActionItem.id == item_id, ActionItem.meeting_id == meeting_id))
    if item is None:
        raise HTTPException(404, "Action item not found")
    db.delete(item); db.commit()
    return Response(status_code=204)




# ── AI endpoints ───────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    text: str  # raw pasted transcript

class ChatRequest(BaseModel):
    question: str
    meeting_ids: list[int] = []   # empty = search all meetings

@app.post("/api/ai/analyze")
def ai_analyze(body: AnalyzeRequest):
    """Parse raw transcript text and return structured meeting data."""
    from .ai import analyze_transcript
    if not body.text.strip():
        raise HTTPException(400, "No transcript text provided")
    try:
        result = analyze_transcript(body.text)
        return result
    except ValueError as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        raise HTTPException(502, f"AI analysis failed: {e}")

@app.post("/api/ai/chat")
def ai_chat(body: ChatRequest, db: Session = Depends(get_db)):
    """Answer a question about meetings using Groq LLM."""
    from .ai import chat_about_meetings
    if not body.question.strip():
        raise HTTPException(400, "No question provided")

    # Fetch relevant meetings with full detail
    if body.meeting_ids:
        meetings_q = select(Meeting).where(Meeting.id.in_(body.meeting_ids))
    else:
        # Use all meetings, ordered by recency, cap at 5 for context window
        meetings_q = select(Meeting).order_by(Meeting.meeting_date.desc()).limit(5)

    meetings_q = meetings_q.options(
        selectinload(Meeting.participants),
        selectinload(Meeting.transcript_lines),
        selectinload(Meeting.action_items),
        selectinload(Meeting.topics),
    )
    meetings = list(db.scalars(meetings_q))
    if not meetings:
        return {"answer": "No meetings found to answer your question."}

    meetings_data = [MeetingDetailOut.from_orm_meeting(m).model_dump() for m in meetings]
    try:
        answer = chat_about_meetings(body.question, meetings_data)
        return {"answer": answer}
    except ValueError as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        raise HTTPException(502, f"AI chat failed: {e}")
