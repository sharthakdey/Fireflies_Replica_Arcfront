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

## Transcript file import

### HLD — High-level design

Capture → Upload transcript opens the same transcript editor used for pasted text. Files are read in the browser. Analyze with AI sends the editable text through the existing transcript analysis endpoint.

### LLD — Low-level design

PDF.js extracts selectable PDF text and Mammoth reads Word .docx documents. The editor also accepts TXT, Markdown, CSV, TSV, LOG, SRT, VTT and JSON. The file limit is 10 MB and PDFs can contain up to 150 pages. Image-only PDFs and legacy .doc files need to be converted first. The AI analyzes the first 12,000 characters. Longer imports retain the full locally parsed transcript when saved.

## Sidebar design

### HLD — High-level design

The rail groups workspace navigation, tools and account controls. The sidebar lists meeting views and searchable personal channels. On phones, the same sidebar opens as a drawer.

### LLD — Low-level design

On desktop, the rail and channel panel are 60 px and 273 px wide. The sidebar uses local Inter at 15 px, 44 px view rows, and theme-specific colors. The library keeps All Meetings as its default view. The rail reuses the app’s Settings and Ask Pip actions, links to Scheduler, and opens the Voice Agent Meetings view. Account and integration actions without connected services use the notebook’s existing info dialog.

## Meeting list, filters and Ask Pip

### HLD — High-level design

Use the same typography and spacing for the meeting library and Ask Pip in both themes. The dated cards open the existing recap, and the two-column filter popover keeps the selected category visible alongside its options. Ask Pip uses the current notebook view and keeps its composer in reach while results scroll.

### LLD — Low-level design

1. Apply notebook-scoped theme colors and local Inter. Meeting dates, titles and metadata use 14 px text at weight 400 with a 20 px line height and `#d1d1d6` text in dark mode. Cards are 68 px tall with a subdued 1 px border and smaller insets on phones.
2. Keep the current filter state and category logic. Give the desktop popover up to 530 px and bind its clear buttons to the existing filter state.
3. Use the existing Slack and Gmail assets, Scheduler route, and recap callbacks in Ask Pip. Wire the composer actions to the current Add meeting and connector dialogs.
4. Check both themes, mobile fit, filter search and reset, recap navigation, and questions against saved notes in Chrome.
