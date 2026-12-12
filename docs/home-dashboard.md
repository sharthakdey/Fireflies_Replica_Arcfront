# Meetly Home dashboard

This document describes the earlier Welcome dashboard. The [assistant workspace](assistant-workspace.md) describes the current chat-first Home.

[Fireflies Welcome dashboard reference](https://guide.fireflies.ai/articles/8020055559-fireflies-welcome-screen-a-guide-to-your-new-home-screen)

The guide covers the Welcome dashboard seen after sign-in. It documents an onboarding screen for an empty library, assistant cards after the first meeting, and a fuller activity list as the library grows. Fireflies also documents a [separate chat-first Home](https://guide.fireflies.ai/articles/5134720340-Meet-the-New-Fireflies-Home-Dashboard) for newer accounts. The Welcome dashboard is the reference for this milestone.

## Reference mapped to Meetly

| Guide area | Meetly implementation |
| --- | --- |
| Getting started, walkthrough and quick start | An empty library shows a welcome card that opens the sample recap, plus shortcuts to upcoming meetings, transcript import and capture. Desktop and mobile apps belong to the optional integrations scope. |
| Personal Assistant | Daily Brief reads the three latest saved summaries. Meeting Prep opens Upcoming. Tasks opens a preview of the planned meeting task workflow. |
| Recent, Upcoming and AI Feed | Recent opens saved meeting details in a summary preview. Upcoming shows a calendar setup state. AI Feed surfaces summaries already stored for recent meetings. |
| Global Search and Ask Pip | Search finds titles, people and saved summaries. Ask Pip looks up saved notes and opens previews of the source meetings. Use Ctrl/Cmd + K for search and Ctrl/Cmd + J for Ask Pip. |
| Meeting Settings | Visitors can save demo preferences for auto-join, recap emails, privacy and transcript language in their browser. These settings describe the intended capture workflow. |
| Account, notifications and invites | The profile menu links to workspace settings and the landing page. Notifications show available meeting recaps. Invite copies a preview link and shows the collaboration status. |
| Capture | Add meeting opens the library form for saving a completed meeting. Transcript import, calendar scheduling, live capture and recording open preview states. |
| Left navigation | Home and Meetings are separate destinations. Ask Pip, Tasks, AI Skills, activity, integrations and settings can be reached from the Home workspace navigation. Email and Slack assistants and voice agents show their setup status. |

## HLD — High-level design

The public landing page hands visitors off to the signed-in demo Home at `/home`. The Home workspace provides a recent-activity view and contextual shortcuts into the existing Meetings library. The FastAPI list endpoint reads persisted meeting metadata, participant names and summaries from SQLite. Home derives its brief, feed, recap previews and search results from that response. Calendar, live capture, speech-to-text, collaboration and account services have preview states within the assignment scope.

The Home interface uses a muted periwinkle and sage background, compact icon navigation and a centered meeting panel with Meetly's wordmark. The user guide supplies the information hierarchy, navigation and interaction reference.

## LLD — Low-level design

1. Build the route at `frontend/src/app/home/page.tsx`. Wire workspace links on the landing page to `/home` and Home in the library back to that route.
2. Load `GET /api/meetings?sort=recent` once when Home mounts. Render a retryable error or the empty onboarding state based on the response. Reuse the records for the activity tabs, brief, search and meeting preview.
3. Keep the workspace chrome, menus, accessible dialogs and meeting preferences in the Home feature. Scope responsive layout styles to the feature's CSS module. Store demo preferences in local storage under `meetly-meeting-preferences`.
4. Add a distinct summary to each SQLite seed meeting on new installs. Keep the existing list API contract and database schema.
5. Verify the landing-to-Home handoff, API-backed recent list and recap, both search shortcuts, settings persistence, notification and capture controls, and navigation back to Home. Check the seeded, empty and unavailable API states at desktop and phone widths.

## Next review milestone

The full meeting detail needs speaker-labelled transcripts, timestamp and playback sync, search highlights, topics and persistent action items. Meeting management needs transcript import, metadata editing and deletion. Review the Home screen and its navigation first, then use the assignment requirements to guide those workflows.
