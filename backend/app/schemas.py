from datetime import datetime

from pydantic import BaseModel, ConfigDict

class ParticipantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str

class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    summary: str
    participants: list[ParticipantResponse]

class DashboardStats(BaseModel):
    total_meetings: int
    total_duration_seconds: int
    total_participants: int

