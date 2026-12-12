# Meetings library milestone

The supplied screenshots show the signed-in Meetings library. One shows All Meetings and an open conversation in the assistant panel. The other shows My Meetings with its hosted/shared switch and the two-column filter panel. Meeting rows are grouped by date and show the title, time, duration and host. Meetly uses its own labels, avatar artwork and demo meeting data.

## HLD — High-level design

The Meetings route uses a compact workspace rail, a channel sidebar, a dated notebook and a right-hand Ask Pip panel. On narrow screens, the channel list and assistant open on demand. Home and the public landing page remain workspace entry points. Capture opens a form for adding a completed meeting, and successful saves return to All Meetings so the new row is easy to find.

FastAPI and SQLite store the meeting, participants and notebook details in one transaction. A one-to-one `meeting_notebook` table adds host, capture source and visibility to the existing meeting schema. The app can open databases that predate these fields. The single-user demo uses workspace visibility to show example shared records. Personal channel membership lives in browser storage.

## LLD — Low-level design

1. Use `GET /api/meetings` for the notebook and Home. Preserve existing search, participant and sort parameters and enrich the response with host, source and visibility. Legacy rows receive safe display defaults.
2. Use `POST /api/meetings` for Capture → Add meeting. Validate input and reuse participants by name. Store manual capture metadata and return the saved row.
3. Derive the selected library view, text search, date groups, filters and sort from the loaded records. My Meetings separates hosted and shared; Uploads and Voice Agent Meetings use the stored capture source.
4. Keep the source list, filter popover, add form and assistant display as small components under the Meetings route. Ask Pip searches saved summaries in the selected library view and opens recap previews from its results.
5. Verify the desktop and phone layouts, Home handoff, All/My views, all six filter categories, channel organization and Ask Pip. Create a record, reload the page and restart the test API to check SQLite persistence.

The Capture form covers completed meeting records and summaries. Live recording, calendar scheduling, audio transcription and full transcript playback have separate milestones.

## Sidebar design

### HLD — High-level design

The rail groups workspace navigation, tools and account controls. The sidebar lists meeting views and searchable personal channels. On phones, the same sidebar opens as a drawer.

### LLD — Low-level design

On desktop, the rail and channel panel are 60 px and 273 px wide. The sidebar uses local Inter at 15 px, 44 px view rows, and theme-specific colors. The library keeps All Meetings as its default view. The rail reuses the app’s Settings and Ask Pip actions, links to Scheduler, and opens the Voice Agent Meetings view. Account and integration actions without connected services use the notebook’s existing info dialog.
