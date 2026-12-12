from datetime import date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from sqlalchemy import Date, DateTime, ForeignKey, String, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .database import Base, get_db
from .models import Meeting
from .notebook import DEMO_HOST

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


class WorkspaceTask(Base):
    __tablename__ = "workspace_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(240))
    assignee: Mapped[str] = mapped_column(String(100))
    completed: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    due_date: Mapped[date | None] = mapped_column(Date)
    meeting_id: Mapped[int | None] = mapped_column(ForeignKey("meetings.id", ondelete="SET NULL"), index=True)


TaskTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=240)]
Assignee = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
MeetingId = Annotated[int, Field(gt=0)]


class TaskCreate(BaseModel):
    title: TaskTitle
    assignee: Assignee = DEMO_HOST
    due_date: date | None = None
    meeting_id: MeetingId | None = None


class TaskUpdate(BaseModel):
    title: TaskTitle | None = None
    assignee: Assignee | None = None
    completed: bool | None = None
    due_date: date | None = None
    meeting_id: MeetingId | None = None

    @model_validator(mode="after")
    def require_values(self):
        for name in self.model_fields_set & {"title", "assignee", "completed"}:
            if getattr(self, name) is None:
                raise ValueError(f"{name} needs a value")
        return self


class TaskResponse(TaskCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    completed: bool
    created_at: datetime


def require_meeting(db: Session, meeting_id: int | None) -> None:
    if meeting_id is not None and db.scalar(select(Meeting.id).where(Meeting.id == meeting_id)) is None:
        raise HTTPException(404, "Meeting not found")


def require_task(db: Session, task_id: int) -> WorkspaceTask:
    task = db.get(WorkspaceTask, task_id)
    if task is None:
        raise HTTPException(404, "Task not found")
    return task


@router.get("", response_model=list[TaskResponse])
def list_tasks(meeting_id: MeetingId | None = None, db: Session = Depends(get_db)):
    query = select(WorkspaceTask).order_by(WorkspaceTask.created_at.desc(), WorkspaceTask.id.desc())
    if meeting_id is not None:
        query = query.where(WorkspaceTask.meeting_id == meeting_id)
    return list(db.scalars(query))


@router.post("", response_model=TaskResponse, status_code=201)
def create_task(draft: TaskCreate, db: Session = Depends(get_db)):
    require_meeting(db, draft.meeting_id)
    task = WorkspaceTask(**draft.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(task_id: int, draft: TaskUpdate, db: Session = Depends(get_db)):
    task = require_task(db, task_id)
    updates = draft.model_dump(exclude_unset=True)
    if "meeting_id" in updates:
        require_meeting(db, draft.meeting_id)
    for name, value in updates.items():
        setattr(task, name, value)
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    db.delete(require_task(db, task_id))
    db.commit()
    return Response(status_code=204)
