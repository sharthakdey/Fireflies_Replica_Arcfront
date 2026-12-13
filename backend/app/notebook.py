from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import ForeignKey, String, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Mapped, Session, mapped_column, relationship

from .database import Base
from .models import Meeting, Participant
from .schemas import MeetingResponse

DEMO_HOST = "Sharthak"
Source = Literal["sample", "manual", "upload", "voice_agent"]
Visibility = Literal["private", "workspace"]
ParticipantName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class NotebookMetadata(Base):
    __tablename__ = "meeting_notebook"

    meeting_id: Mapped[int] = mapped_column(ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True)
    host_name: Mapped[str] = mapped_column(String(100))
    source: Mapped[Source] = mapped_column(String(20))
    visibility: Mapped[Visibility] = mapped_column(String(20))
    meeting: Mapped[Meeting] = relationship()


class NotebookMeeting(MeetingResponse):
    host_name: str = DEMO_HOST
    source: Source = "sample"
    visibility: Visibility = "private"


class MeetingDraft(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
    meeting_date: datetime
    duration_seconds: int = Field(default=0, ge=0, le=86_400)
    participant_names: list[ParticipantName] = Field(default_factory=list, max_length=30)
    summary: Annotated[str, StringConstraints(strip_whitespace=True, max_length=8_000)] = ""
    visibility: Visibility = "private"


def notebook_meeting(meeting: Meeting, details: NotebookMetadata | None) -> NotebookMeeting:
    result = NotebookMeeting.model_validate(meeting)
    if details is not None:
        result.host_name = details.host_name
        result.source = details.source
        result.visibility = details.visibility
    return result


def save_meeting(db: Session, draft: MeetingDraft) -> NotebookMeeting:
    names = list(dict.fromkeys(draft.participant_names))
    if names:
        statement = insert(Participant).values([{"name": name} for name in names])
        db.execute(statement.on_conflict_do_nothing(index_elements=[Participant.name]))
    people = list(db.scalars(select(Participant).where(Participant.name.in_(names)))) if names else []
    date = draft.meeting_date
    if date.tzinfo is not None:
        date = date.astimezone().replace(tzinfo=None)
    meeting = Meeting(
        title=draft.title,
        meeting_date=date,
        duration_seconds=draft.duration_seconds,
        summary=draft.summary,
        participants=people,
    )
    db.add(meeting)
    db.flush()  # get meeting.id before inserting notebook row
    # Use upsert so retries / duplicate calls never crash
    nb_stmt = insert(NotebookMetadata).values(
        meeting_id=meeting.id,
        host_name=DEMO_HOST,
        source="manual",
        visibility=draft.visibility,
    ).on_conflict_do_nothing(index_elements=[NotebookMetadata.meeting_id])
    db.execute(nb_stmt)
    db.flush()
    # reload with relationship
    db.refresh(meeting)
    details = db.scalar(select(NotebookMetadata).where(NotebookMetadata.meeting_id == meeting.id))
    result = notebook_meeting(meeting, details)
    db.commit()
    return result
