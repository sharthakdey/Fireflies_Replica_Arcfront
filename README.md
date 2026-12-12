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

Open `http://localhost:3000/` for the public landing page. Choose **Open workspace** to enter Home at `/home`. Choose **Meetings** from the workspace navigation to open the library at `/meetings`.

## Home dashboard

Get started opens the chat-first workspace. Daily Brief, Meeting Prep and Task Manager are available from its assistant menu. The [assistant workspace plan](docs/assistant-workspace.md) covers dark mode, local scheduling and the tasks API.

[Home dashboard reference analysis and implementation plan](docs/home-dashboard.md) covers the Fireflies guide, the HLD and LLD, and how to test this milestone.

## Meetings library

Open `/meetings` to switch between All Meetings, My Meetings, Uploads and Voice Agent Meetings. Choose **Capture → Add meeting** to save a completed meeting and summary. The [Meetings library plan](docs/meetings-library.md) documents the filters, preview panel, API and SQLite changes.

For custom preview or deployment origins, set `NEXT_PUBLIC_API_URL` on the frontend and the comma-separated `MEETLY_ALLOWED_ORIGINS` on the API.

## Landing page implementation plan

**HLD — High-level design.** The public homepage introduces Pip, shows an illustrated meeting workflow and lets visitors explore a sample recap. Its primary action leads to the workspace Home. The homepage renders independently of the API so visitors can try the example while the backend starts.

**LLD — Low-level design.**

1. Serve the landing page from the Next.js App Router at `frontend/src/app/page.tsx`. Keep the library at `/meetings`.
2. Follow the public reference from its announcement and navigation through the night-sky hero, mascot portrait, rotating headline, paired buttons and wide illustration. Use original Meetly artwork stored in `frontend/public/landing/`. The 3D scene is a pre-rendered image.
3. Keep announcement dismissal, mobile navigation and the sample recap selector in `landing-interactions.tsx`. The explicitly labelled example illustrates one conversation across three views. The FAQ uses native HTML disclosures.
4. Scope the responsive layout to `landing.module.css`. Reduced-motion preferences keep the first headline word visible.

**Review this milestone.** Open the homepage at desktop and phone widths. Try the two hero buttons, switch through all three sample views, expand a question and use the mobile menu. Run `npm run build` from `frontend/` to check the production bundle.

The backend creates `backend/meetly.db` and seeds it on first startup. The database is the source of truth for meetings and participant records, which the frontend reads and writes through REST APIs.

