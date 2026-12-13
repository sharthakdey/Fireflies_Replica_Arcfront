from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


# ── Participant ────────────────────────────────────────────────────────────────

class ParticipantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: Optional[str] = None


# ── Transcript ─────────────────────────────────────────────────────────────────

class TranscriptLineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    speaker_name: str
    text: str
    start_seconds: float
    end_seconds: float


# ── Action Items ───────────────────────────────────────────────────────────────

class ActionItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    text: str
    assignee: Optional[str] = None
    completed: bool


class ActionItemCreate(BaseModel):
    text: str
    assignee: Optional[str] = None


class ActionItemUpdate(BaseModel):
    text: Optional[str] = None
    assignee: Optional[str] = None
    completed: Optional[bool] = None


# ── Topics ─────────────────────────────────────────────────────────────────────

class TopicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    start_seconds: float


# ── Meeting ────────────────────────────────────────────────────────────────────

class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    summary: str
    overview: str
    audio_url: Optional[str] = None
    participants: list[ParticipantResponse]


class MeetingDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    summary: str
    overview: str
    audio_url: Optional[str] = None
    participants: list[ParticipantResponse]
    transcript_lines: list[TranscriptLineResponse]
    action_items: list[ActionItemResponse]
    topics: list[TopicResponse]


class MeetingCreate(BaseModel):
    title: str
    meeting_date: datetime
    duration_seconds: int = 0
    summary: str = ""
    overview: str = ""
    participant_names: list[str] = []


class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    meeting_date: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    summary: Optional[str] = None
    overview: Optional[str] = None
    participant_names: Optional[list[str]] = None


# ── Dashboard ──────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_meetings: int
    total_duration_seconds: int
    total_participants: int
