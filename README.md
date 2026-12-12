# Meetly

Meetly is a Fireflies-inspired meeting intelligence workspace built for the SDE assignment.

## Current milestone

The first vertical slice includes:

- FastAPI + SQLAlchemy + SQLite backend
- Idempotent seed data for six meetings
- Next.js + TypeScript dashboard
- API-backed meeting library and dashboard statistics
- Title search, participant filtering, and recent/oldest sorting
- Responsive Fireflies-inspired application shell

## Run locally

Backend:

```powershell
cd backend
python -m pip install -r requirements.txt
$env:PYTHONPATH = "."
python -m uvicorn app.main:app --reload --port 8000
```

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000/meetings`.

The backend creates `backend/meetly.db` and seeds it on first startup. The database is the source of truth; the frontend only reads through REST APIs.

