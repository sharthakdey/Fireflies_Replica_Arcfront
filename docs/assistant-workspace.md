# Assistant workspace

The latest screenshots show a chat-first Home with a narrow workspace rail, an assistant menu, a large composer and quick links. Daily Brief, Meeting Prep and Task Manager use the same navigation. Meetly follows that structure in light and dark modes with its own branding.

## HLD — High-level design

Get started opens `/home`. Each assistant tool has its own URL and shares the workspace layout. Home and Daily Brief find answers in saved meeting summaries. Meeting Prep separates future meetings from completed ones and surfaces notes from conversations with overlapping participants. Capture retains the existing completed-meeting workflow and can also save a future meeting to the local schedule.

Task Manager stores personal tasks and meeting-linked action items through FastAPI. SQLite creates the additive `workspace_tasks` table on startup. Each row holds an assignee, completion status, creation date, optional due date and optional meeting foreign key. Theme, chat history and prep notes are browser preferences. External email, Slack and calendar connectors remain demo entry points.

## LLD — Low-level design

1. Use the shared layout in `frontend/src/app/home/layout.tsx` for Home, Daily Brief, Meeting Prep and Task Manager. The layout fetches the existing meeting list once and provides common navigation, search and recap previews.
2. Use simple keyword matching across saved summaries for chat. Daily Brief limits the meeting set to the selected period. Meeting Prep scopes context to the selected meeting and previous conversations with its participants.
3. Read and write tasks via `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/{id}` and `DELETE /api/tasks/{id}`. The list accepts an optional `meeting_id` for future meeting detail integration. Group tasks in the UI by creation date, due date or status.
4. Apply a shared light/dark preference to the workspace, including the Meetings library and its dialogs. Preserve the public marketing page styling.
5. Verify the Get started flow, assistant navigation, saved chat, dated brief, local scheduling, task CRUD, and theme persistence across routes and reloads.

## Sidebar visual reference

The Home shell uses the supplied 14 px Inter text and 20 px line height. The later side-by-side screenshot provided a matte dark sidebar sample of `#0e0e0e`. The rail groups account and workspace tools, and the secondary sidebar holds assistant routes, chat history, feedback and connectors. Feedback is stored only in the browser.

Inter is served locally under the bundled SIL Open Font License. The Gmail icon comes from Google's published asset and the Slack mark from Slack's CDN. The remaining outline controls use the existing Lucide icon set with sidebar sizing and stroke settings.

## Chat layout

The initial Home view centers a 698 px composer and the integration cards within the area beside the sidebar. Sending the first message switches to a 784 px conversation with right-aligned questions, plain-text replies, response actions and a sticky follow-up box. Phone widths use fluid gutters. Follow-ups append to the same browser-local chat. Existing one-question chats continue to load.

Home uses a 25 px desktop heading at weight 500, 15 px text in the composer and conversation, and 14 px card titles at weight 500.

The assistant toolbar uses a 14 px desktop edge inset, a 120 × 34 px Capture control and a divider before Notifications. The compact layout reduces the gaps and hides the divider on phones.

The toolbar search opens a top-aligned modal in both themes. It starts with the latest meeting and uses the existing title, summary and participant matching when you type. The modal uses a 676 px maximum width and 12 px minimum side gutters. Clicking a result opens the existing recap preview.

Connector marks use the Google Sheets asset published by Google and the Ashby and Asana assets from the public Fireflies integrations catalog. The circular Zoom camera uses [Streamline's Zoom mark](https://plainicons.com/icons/streamline-logos/zoom-logo-2-solid) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with a blue fill and white camera.

## Daily Brief layout

### HLD — High-level design

Daily Brief uses a centered column for the selected period, the brief or empty state, and a sticky follow-up composer. The Slack and Gmail buttons open the existing connector previews.

### LLD — Low-level design

The page uses a 784 px maximum content width, a 58 px composer and local Inter. The dark canvas uses the reference’s `#131314` color. A native date-range selector powers both the period label and the pencil button. The existing meeting cache and filtering supply the summaries and follow-up answers.
