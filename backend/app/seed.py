from datetime import datetime, timedelta

from .database import Base, SessionLocal, engine
from .models import Meeting, Participant
from .notebook import DEMO_HOST, NotebookMetadata

SEED_MEETINGS = [
    (
        "Q4 product launch planning", 42, ["Alex Morgan", "Priya Sharma", "Sam Wilson"],
        "The team approved a 20-customer pilot before the public launch. Priya will verify signup analytics, "
        "and Sam will draft the launch email once the pilot date is confirmed.",
    ),
    (
        "Engineering sprint review", 36, ["Priya Sharma", "Diego Ramos", "Nina Patel"],
        "The export queue is ready for staging. Diego will add a retry limit before release, "
        "and Nina will retest the timeout reported by support.",
    ),
    (
        "Customer discovery — Acme Corp", 54, ["Alex Morgan", "Maya Chen", "Jordan Lee"],
        "Acme needs action owners and due dates in its weekly recap. Maya will send an example summary, "
        "and Jordan will validate the workflow with two account managers.",
    ),
    (
        "Marketing campaign kickoff", 31, ["Sam Wilson", "Maya Chen", "Nina Patel"],
        "The launch campaign will open with a customer story. Sam will prepare email copy, "
        "and Maya will request approval for the quote before sending it to design.",
    ),
    (
        "Weekly team standup", 18, ["Alex Morgan", "Priya Sharma", "Jordan Lee"],
        "Onboarding metrics are ready to review. Jordan will clarify the first-run copy "
        "while Alex checks the staging access blocker with platform engineering.",
    ),
    (
        "Technical architecture review", 67, ["Diego Ramos", "Nina Patel", "Alex Morgan"],
        "The first release will store meeting records and transcript segments in SQLite. "
        "Diego will add a transcript index, and Nina will plan the backup and restore check.",
    ),
]

def seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Meeting).count():
            return
        now = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
        people: dict[str, Participant] = {}
        for index, (title, duration_minutes, names, summary) in enumerate(SEED_MEETINGS):
            participants = []
            for name in names:
                people.setdefault(name, Participant(name=name))
                participants.append(people[name])
            meeting = Meeting(
                title=title,
                meeting_date=now - timedelta(days=index),
                duration_seconds=duration_minutes * 60,
                summary=summary,
                participants=participants,
            )
            host, source, visibility = {
                2: ("Maya Chen", "upload", "workspace"),
                5: (DEMO_HOST, "voice_agent", "private"),
            }.get(index, (DEMO_HOST, "sample", "private"))
            db.add(NotebookMetadata(meeting=meeting, host_name=host, source=source, visibility=visibility))
        db.commit()

if __name__ == "__main__":
    seed()

