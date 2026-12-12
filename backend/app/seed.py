from datetime import datetime, timedelta

from .database import Base, SessionLocal, engine
from .models import Meeting, Participant

SEED_MEETINGS = [
    ("Q4 product launch planning", 42, ["Alex Morgan", "Priya Sharma", "Sam Wilson"]),
    ("Engineering sprint review", 36, ["Priya Sharma", "Diego Ramos", "Nina Patel"]),
    ("Customer discovery — Acme Corp", 54, ["Alex Morgan", "Maya Chen", "Jordan Lee"]),
    ("Marketing campaign kickoff", 31, ["Sam Wilson", "Maya Chen", "Nina Patel"]),
    ("Weekly team standup", 18, ["Alex Morgan", "Priya Sharma", "Jordan Lee"]),
    ("Technical architecture review", 67, ["Diego Ramos", "Nina Patel", "Alex Morgan"]),
]

def seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Meeting).count():
            return
        now = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
        people: dict[str, Participant] = {}
        for index, (title, duration_minutes, names) in enumerate(SEED_MEETINGS):
            participants = []
            for name in names:
                people.setdefault(name, Participant(name=name))
                participants.append(people[name])
            db.add(Meeting(title=title, meeting_date=now - timedelta(days=index), duration_seconds=duration_minutes * 60, summary="A focused discussion with decisions and follow-up items for the team.", participants=participants))
        db.commit()

if __name__ == "__main__":
    seed()

