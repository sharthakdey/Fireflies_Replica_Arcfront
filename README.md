# Meetly

Meetly is a Fireflies-inspired meeting workspace built for a full-stack engineering assignment. Start with a saved meeting or bring your own transcript. Meetly lets you search what was said, review the summary, and track what people agreed to do.

- [Open the live app](https://frontend-beta-ashy-73.vercel.app/)
- [Explore the live API in Swagger UI](https://meetly-backend-hmx1.onrender.com/docs)

## Try the app

1. Open the live app and enter the workspace. Select **Meetings** from the sidebar. A fresh database starts with six demo meetings.
2. Open **Technical architecture review** from **All Meetings**. Search the transcript for `SQLite`, click a timestamp, and open **Actions** or **Topics** to see how the discussion was organized.
3. To bring your own transcript, choose **Capture → Upload transcript**. Review the extracted text, click **Analyze with AI**, check the suggested title and action items, then click **Save meeting**. You can also paste text in **Capture → Add meeting → Transcript**.
4. Ask **Ask Fred** a question about the current view. Try “What storage did the team choose?” from **Voice Agent Meetings** to scope the question to the seeded architecture meeting.

| Area | What you can do |
| --- | --- |
| Meetings library | Browse by date, sort by recency, search titles, saved summaries, or participants, and filter by host, participants, date range, duration, capture source, or visibility. Organize meetings with browser-local channels. |
| Meeting detail | Search and highlight transcript lines, jump to timestamps, play the transcript with browser text-to-speech, and export notes as Markdown. |
| Meeting management | Create a meeting, edit its metadata, delete it, and add, complete, or remove meeting action items. |
| Workspace | Use Home chat, Daily Brief, Meeting Prep, and Task Manager. The workspace supports light and dark themes. |

## Run locally

You’ll need **Python 3.13**, **Node.js 22 LTS**, npm, and Git. A Groq API key enables live summaries and chat. Seeded transcripts, saved summaries, search, editing, and task management work with just the local backend and frontend.

```sh
git clone https://github.com/sharthakdey/Fireflies_Replica_Arcfront.git
cd Fireflies_Replica_Arcfront
```

### 1. Start FastAPI

From the repository root, open a terminal and run the commands for your system. Keep this terminal open.

**Windows PowerShell**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**macOS or Linux**

```sh
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

For AI features, create `backend/.env` with `GROQ_API_KEY=your_key_here` and restart FastAPI. Keep the key in the backend environment.

Open the [local health check](http://localhost:8000/api/health) and look for `{"status":"ok"}`. The first startup creates `backend/meetly.db` and seeds six records with summaries, transcripts, action items, and topics. Later startups reuse the same file.

### 2. Start Next.js

From the repository root, open a second terminal.

```sh
cd frontend
npm ci
npm run dev
```

Open [Meetly locally](http://localhost:3000/meetings). The frontend defaults to `http://localhost:8000/api`. If the backend runs on a different host or port, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` and restart Next.js. If the frontend port changes, add its exact origin to `MEETLY_ALLOWED_ORIGINS` in `backend/.env` and restart FastAPI.

| Variable | Where to set it | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Frontend | Browser-accessible backend URL ending in `/api`. Defaults to `http://localhost:8000/api`. |
| `MEETLY_ALLOWED_ORIGINS` | Backend | Comma-separated frontend origins allowed to call the API. Use exact origins without trailing slashes. Local defaults cover `http://localhost:3000` and `http://127.0.0.1:3000`. |
| `GROQ_API_KEY` | Backend | Credential for **Analyze with AI** and Ask Fred. |
| `DATABASE_PATH` | Backend | SQLite file path, relative to the backend’s working directory when a relative path is used. Defaults to `./meetly.db`. |

## Architecture overview

### HLD — High-level design

Next.js renders the workspace and calls the FastAPI JSON API. FastAPI validates requests, uses SQLAlchemy to read and write SQLite, and calls Groq when someone requests AI analysis or chat.

```mermaid
flowchart LR
    Browser[Browser] --> UI[Next.js on Vercel]
    Browser -->|JSON requests| API[FastAPI on Render]
    Browser --> Local[Browser storage]
    API --> DB[(SQLite)]
    API -->|Analysis and chat| Groq[Groq]
```

### LLD — Low-level design

| Path | Responsibility |
| --- | --- |
| `frontend/src/app/` | Next.js routes for the landing page, Home, the Meetings library, and meeting detail pages. |
| `frontend/src/app/meetings/transcript-file.ts` | Reads PDF, Word, and supported text files in the browser. |
| `backend/app/main.py` | Meeting, transcript, action-item, and AI endpoints. |
| `backend/app/models.py` and `backend/app/notebook.py` | Database models, library metadata, and meeting creation. |
| `backend/app/tasks.py` | Workspace task model and CRUD endpoints. |
| `backend/app/ai.py` and `backend/app/seed.py` | Groq integration and built-in meeting data. |
| `render.yaml` | Render service configuration. |

**From file to transcript**

1. PDF.js extracts selectable PDF text and Mammoth reads Word `.docx` files. The app also opens TXT, Markdown, CSV, TSV, LOG, SRT, VTT, and JSON. A file can be up to 10 MB, and a PDF can have up to 150 pages. Scan-only PDFs need OCR first. Legacy Word `.doc` files can be saved as `.docx` before import.
2. Extracted text goes into the same editor and analysis flow as pasted text. The browser reads the document locally. When you click **Analyze with AI**, FastAPI sends transcript text to Groq. Analysis uses the first 12,000 characters, and longer files retain the full locally parsed transcript on save.
3. **Save meeting** creates the meeting and receives its ID. The frontend uses that ID in separate requests to save the transcript lines and any extracted action items. Seeded meetings also include chapter markers. Analyze can suggest chapters during import, while the current save flow persists the transcript and action items.
4. When the meeting opens, the API loads its transcript lines in timestamp order. The player uses browser speech synthesis to read the saved text aloud.

## Database schema

| Table | Important fields | What it stores |
| --- | --- | --- |
| `meetings` | `id` (primary key), `title`, `meeting_date`, `duration_seconds`, `summary`, `overview`, `audio_url` | One row per meeting. The audio URL is optional, and the current transcript player uses browser speech synthesis. |
| `participants` | `id` (primary key), `name` (unique), `email` | Reusable participants. Email is optional. |
| `meeting_participants` | `meeting_id`, `participant_id` (combined primary key) | Links meetings and participants. A person can appear in several meetings. |
| `meeting_notebook` | `meeting_id` (primary and foreign key), `host_name`, `source`, `visibility` | One set of library metadata per meeting. |
| `transcript_lines` | `id`, `meeting_id`, `speaker_name`, `text`, `start_seconds`, `end_seconds` | Speaker turns in the transcript with their timestamps. |
| `action_items` | `id`, `meeting_id`, `text`, `assignee`, `completed` | Follow-ups attached to a meeting. |
| `topics` | `id`, `meeting_id`, `title`, `start_seconds` | Chapter markers in a meeting. |
| `workspace_tasks` | `id`, `title`, `assignee`, `completed`, `created_at`, `due_date`, `meeting_id` | Task Manager entries with optional due dates and meeting links. |

For example, two lines with `meeting_id = 12` belong to meeting `12`, even if those same speakers appear elsewhere. Participants are linked through the junction table, and transcript lines, action items, and topics point directly to their meeting. Channels, Home chat history, theme, and meeting prep notes are stored in the current browser.

## API overview

Use [local Swagger UI](http://localhost:8000/docs) or the [hosted API docs](https://meetly-backend-hmx1.onrender.com/docs) to inspect request bodies and try calls. The local base URL is `http://localhost:8000`. Routes below include the `/api` prefix.

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Returns the API health status. |
| `GET` | `/api/dashboard/stats` | Returns meeting and participant counts and total meeting duration. |
| `GET` | `/api/meetings` | Lists meeting metadata. Supports `search`, `participant`, and `sort=recent` or `sort=oldest`. API text search covers titles and summaries. |
| `POST` | `/api/meetings` | Creates a meeting and returns its ID. Accepts a title, meeting date, duration, participant names, summary, and visibility. |
| `GET` | `/api/meetings/{meeting_id}` | Loads meeting details, participants, transcript lines, action items, and topics. |
| `PUT` | `/api/meetings/{meeting_id}` | Updates the supplied meeting metadata or participant names. |
| `DELETE` | `/api/meetings/{meeting_id}` | Deletes a meeting. |
| `POST` | `/api/meetings/{meeting_id}/transcript` | Saves a `lines` array. Set `replace` to `false` to append. The default replaces existing lines. |
| `POST` | `/api/meetings/{meeting_id}/action-items` | Creates a follow-up with text and an optional assignee. |
| `PATCH` | `/api/meetings/{meeting_id}/action-items/{item_id}` | Updates follow-up text, assignee, or completion. |
| `DELETE` | `/api/meetings/{meeting_id}/action-items/{item_id}` | Removes a meeting follow-up. |
| `GET` | `/api/tasks` | Lists workspace tasks, optionally filtered by `meeting_id`. |
| `POST` | `/api/tasks` | Creates a task with a title and optional assignee, due date, and meeting link. |
| `PATCH` | `/api/tasks/{task_id}` | Updates the supplied task fields. |
| `DELETE` | `/api/tasks/{task_id}` | Deletes a workspace task. |
| `POST` | `/api/ai/analyze` | Accepts `{"text":"..."}` and returns suggested meeting details from transcript text. |
| `POST` | `/api/ai/chat` | Accepts a `question` and optional `meeting_ids` to answer from stored meeting notes. |

**Read-only examples**

```sh
curl http://localhost:8000/api/health
curl "http://localhost:8000/api/meetings?search=architecture&sort=recent"
```

## Deployment and demo assumptions

- **Render** loads `render.yaml` from `main`, builds from `backend/`, pins Python to `3.13.18`, and uses `/api/health` as its health check. Set `GROQ_API_KEY` and `MEETLY_ALLOWED_ORIGINS` in Render. The deployed origin is currently `https://frontend-beta-ashy-73.vercel.app`.
- **Vercel** builds from `frontend/`. Set production `NEXT_PUBLIC_API_URL` to the Render origin plus `/api`, for example `https://meetly-backend-hmx1.onrender.com/api`. Redeploy the frontend after changing the variable. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
- **Storage on the live demo** uses SQLite on Render Free’s temporary filesystem. The backend seeds an empty database on startup. Meetings created during the demo can reset after a spin-down, restart, or redeploy. Local records persist in the SQLite file across restarts. [Render Free limits](https://render.com/docs/free)
- **Workspace access** uses one shared demo workspace and a preset profile. Visibility is used for library views. Use sample material in the public demo.
- **Media and integrations** use seeded or imported transcript text and browser text-to-speech. Live bot capture, speech-to-text, external connectors, and team invitations are outside the demo’s working scope.

## Quick verification checklist

1. **API and data** — Open `/api/health`, list the seed meetings, and open a seeded detail page with transcript lines and action items.
2. **Transcript and import** — Search a seeded transcript, then import a short PDF or `.docx` and verify the extracted text before analysis.
3. **Write and reload** — Save a local test meeting, reopen it, complete an action item, and refresh to confirm the change persisted.
4. **AI and build** — With a Groq key, analyze an uploaded transcript and ask a question about a seeded meeting. Run `npm run build` in `frontend/` to check type checking and the production bundle.

More design notes are available for the [assistant workspace](docs/assistant-workspace.md), [Meetings library](docs/meetings-library.md), and [Home dashboard](docs/home-dashboard.md).

