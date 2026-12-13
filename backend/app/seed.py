from datetime import datetime, timedelta

from .database import Base, SessionLocal, engine
from .models import ActionItem, Meeting, Participant, Topic, TranscriptLine
from .notebook import DEMO_HOST, NotebookMetadata

# â”€â”€ Seed data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

SEED_MEETINGS = [
    {
        "title": "Q4 product launch planning",
        "duration_minutes": 42,
        "participants": ["Alex Morgan", "Priya Sharma", "Sam Wilson"],
        "summary": (
            "The team approved a 20-customer pilot before the public launch. "
            "Priya will verify signup analytics, and Sam will draft the launch email once the pilot date is confirmed."
        ),
        "overview": "Pilot scope defined, email copy owner assigned, launch date pending pilot results.",
        "topics": [
            (0, "Welcome & agenda"),
            (180, "Pilot scope discussion"),
            (780, "Email copy ownership"),
            (1500, "Launch date and next steps"),
        ],
        "action_items": [
            ("Priya to verify signup analytics dashboard", "Priya Sharma"),
            ("Sam to draft launch email copy", "Sam Wilson"),
            ("Alex to confirm pilot customer list", "Alex Morgan"),
        ],
        "transcript": [
            (0, 28, "Alex Morgan", "Good morning everyone. Today we need to lock down the Q4 launch plan. I want us to leave with a clear pilot scope and owners on each action item."),
            (30, 72, "Priya Sharma", "Sounds good. I pulled the latest signup numbers this morning. We're sitting at around 340 signups from the beta waitlist, which gives us a solid pool to pick the pilot from."),
            (75, 118, "Sam Wilson", "Before we decide on scope, can we align on what success looks like for the pilot? Are we measuring activation rate, retention, or something else?"),
            (120, 165, "Alex Morgan", "Great question. Primary metric is 7-day activation. Secondary is support ticket volume. We want both of those before we open to the full list."),
            (168, 220, "Priya Sharma", "If we go with 20 customers I can segment by industry vertical so we get representative feedback. I'd recommend pulling 10 from SaaS and 10 from professional services."),
            (225, 268, "Sam Wilson", "That segmentation makes sense. I'd also want to send a personal outreach email rather than a bulk blast. Something that feels warm and hand-picked."),
            (272, 315, "Alex Morgan", "Agreed. Sam, can you take ownership of that email copy? Let's target having a draft by Friday so we can review it next week."),
            (318, 360, "Sam Wilson", "Sure, I can do that. I'll model it off the enterprise onboarding templates we used in Q2."),
            (363, 410, "Priya Sharma", "One thing I need to flag â€” the analytics dashboard has a known data gap from September 14th to 18th. I'll need to fix that before we can trust the activation funnel numbers."),
            (415, 458, "Alex Morgan", "How long will that take to patch, Priya?"),
            (460, 502, "Priya Sharma", "Probably two days once I get access to the raw export. I'll ping the data team today."),
            (505, 560, "Sam Wilson", "While Priya sorts that out, I can start the email draft and we can refine it once the pilot date is confirmed. Does that work?"),
            (563, 610, "Alex Morgan", "Perfect. Let's plan to meet again Thursday to review Sam's draft and get Priya's analytics update. I'll send a calendar invite."),
            (613, 650, "Priya Sharma", "Sounds great. One last thing â€” do we need sign-off from legal on the pilot agreement before we reach out?"),
            (652, 710, "Alex Morgan", "Yes, good catch. I'll loop in legal today and confirm the template is good to go. We won't send the first email until we have that cleared."),
            (715, 755, "Sam Wilson", "Perfect. So to recap â€” 20 customers, two verticals, Priya fixes analytics, I draft the email, Alex confirms with legal and the pilot list. We review Thursday."),
            (758, 780, "Alex Morgan", "Exactly right. Thanks everyone, this was productive. Talk Thursday."),
        ],
    },
    {
        "title": "Engineering sprint review",
        "duration_minutes": 36,
        "participants": ["Priya Sharma", "Diego Ramos", "Nina Patel"],
        "summary": (
            "The export queue is ready for staging. Diego will add a retry limit before release, "
            "and Nina will retest the timeout reported by support."
        ),
        "overview": "Export queue approved for staging; two blocking issues assigned before release.",
        "topics": [
            (0, "Sprint summary"),
            (240, "Export queue review"),
            (780, "Timeout regression"),
            (1440, "Next sprint planning"),
        ],
        "action_items": [
            ("Diego to add retry limit to export queue", "Diego Ramos"),
            ("Nina to retest timeout issue from support ticket #4821", "Nina Patel"),
            ("Priya to update staging deployment checklist", "Priya Sharma"),
        ],
        "transcript": [
            (0, 45, "Priya Sharma", "Let's get started. This sprint we completed 11 of the 13 planned tickets. The two carry-overs are both blocked on external dependencies, not engineering capacity."),
            (48, 92, "Diego Ramos", "The export queue work is done on my end. All unit tests are passing and I ran a manual smoke test with a 500-row dataset â€” it processed in under 3 seconds."),
            (95, 140, "Nina Patel", "I did a full review of Diego's export PR yesterday. Code looks solid. The only thing I'd flag is there's no retry limit if the queue worker fails partway through a job."),
            (143, 188, "Diego Ramos", "Good catch. I was planning to add that after the initial merge but I can move it up. I'd say two hours of work to add a configurable max retry with exponential backoff."),
            (191, 235, "Priya Sharma", "Let's make that a blocker before it goes to staging. Diego, can you have that in by end of day tomorrow?"),
            (238, 275, "Diego Ramos", "Yes, definitely. I'll open a follow-up ticket and self-assign it."),
            (278, 325, "Nina Patel", "On the timeout issue â€” support escalated ticket 4821 yesterday. A customer hit a 30-second timeout on the transcript fetch endpoint when their meeting had over 400 lines. That wasn't caught in our test suite because we only tested up to 200 lines."),
            (328, 375, "Priya Sharma", "Is this blocking anyone right now or is it isolated to that one customer?"),
            (378, 418, "Nina Patel", "Isolated so far but it's a reproducible bug. I need to retest with a 400-plus line fixture and then we can decide if it needs a hotfix or can wait for next sprint."),
            (421, 462, "Diego Ramos", "My hunch is it's a missing database index on the transcript lines table. The query is probably doing a full scan. I can look at the query plan if that helps."),
            (465, 505, "Nina Patel", "Yes, please do that in parallel while I prep the test fixture. If it's the index, that's a quick fix."),
            (508, 550, "Priya Sharma", "Alright. Diego on retry limit by tomorrow, Nina on the timeout retest by Wednesday. If the fix is straightforward we'll cherry-pick it to the release branch."),
            (553, 590, "Diego Ramos", "One more thing â€” the staging deployment checklist is a bit outdated. It still references the old environment variables from before we migrated secrets to the vault."),
            (593, 635, "Priya Sharma", "I'll update that today. I need to do a pass on it anyway before we deploy. Good catch."),
            (638, 680, "Nina Patel", "Anything else before we close? I want to flag that next sprint we should allocate time for load testing the export endpoint before it goes to production."),
            (683, 720, "Priya Sharma", "Agreed. I'll add a load testing ticket to the backlog and we can discuss scope in sprint planning Friday. Good sprint, everyone."),
        ],
    },
    {
        "title": "Customer discovery â€” Acme Corp",
        "duration_minutes": 54,
        "participants": ["Alex Morgan", "Maya Chen", "Jordan Lee"],
        "summary": (
            "Acme needs action owners and due dates in its weekly recap. Maya will send an example summary, "
            "and Jordan will validate the workflow with two account managers."
        ),
        "overview": "Acme wants structured recap reports with assignees and deadlines; follow-up workflow to be validated.",
        "topics": [
            (0, "Introductions"),
            (300, "Current pain points"),
            (1080, "Recap report requirements"),
            (2100, "Next steps"),
        ],
        "action_items": [
            ("Maya to send example recap summary to Acme", "Maya Chen"),
            ("Jordan to validate workflow with two Acme account managers", "Jordan Lee"),
            ("Alex to schedule follow-up call in two weeks", "Alex Morgan"),
        ],
        "transcript": [
            (0, 48, "Alex Morgan", "Thank you for joining us today. We're here to understand how your team handles meeting follow-ups and where you're feeling the most friction."),
            (50, 95, "Jordan Lee", "Absolutely. We've been evaluating tools for the last quarter and the recurring theme from our AMs is that meeting notes end up in Slack and nobody knows who owns what by end of day."),
            (98, 145, "Maya Chen", "That's a really common pattern. Can you walk us through what a typical post-meeting workflow looks like for your team right now?"),
            (148, 210, "Jordan Lee", "Sure. The meeting host usually writes a quick summary in the Slack channel, action items get threaded below, but there's no assignment, no due date, and no way to track completion without manually following up."),
            (213, 260, "Alex Morgan", "So the problem isn't capturing the information, it's giving it structure and accountability after the meeting."),
            (262, 308, "Jordan Lee", "Exactly. And the weekly recap that goes to leadership is basically assembled by hand every Friday afternoon. It takes one of our senior AMs about 90 minutes."),
            (310, 358, "Maya Chen", "What would an ideal recap look like for you? If you could design it from scratch, what would it include?"),
            (360, 418, "Jordan Lee", "At minimum â€” meeting title, date, attendees, a three to five sentence summary, and a table of action items with owner, due date, and status. That's it. Clean and scannable."),
            (420, 465, "Alex Morgan", "That's very achievable. We can generate that automatically from the transcript. Would you want that sent by email, or pulled into a shared doc?"),
            (468, 510, "Jordan Lee", "Email first. Our team lives in email. If there's a Notion integration later, great, but email is the baseline."),
            (513, 560, "Maya Chen", "I can send you an example of what our generated recap looks like so you can share it with your AMs and get their reaction before we go further."),
            (562, 605, "Jordan Lee", "That would be perfect. Even a mock-up would help. Some of them are skeptical about AI-generated content, so seeing the format matters."),
            (608, 655, "Alex Morgan", "Totally fair. Maya, can you put together a sample recap using one of our internal meetings and send it over by Thursday?"),
            (658, 695, "Maya Chen", "Yes, I'll use the Q4 planning meeting â€” that one has a good mix of decisions and action items."),
            (698, 740, "Jordan Lee", "One thing we'd need before any rollout is a brief to our account managers. Can we do a 20-minute walkthrough with two of them before committing to a broader pilot?"),
            (743, 788, "Alex Morgan", "Absolutely. Jordan, would you be comfortable setting that up on your end? We'll come prepared with the sample recap and a quick demo."),
            (790, 835, "Jordan Lee", "Sure. I'll identify two AMs who are most vocal about this problem and get a time on the calendar for next week."),
            (838, 880, "Alex Morgan", "Perfect. Let's plan a follow-up call in two weeks to debrief after the AM sessions. I'll send a calendar invite today."),
            (882, 920, "Maya Chen", "Looking forward to it. This is exactly the use case we were built for."),
        ],
    },
    {
        "title": "Marketing campaign kickoff",
        "duration_minutes": 31,
        "participants": ["Sam Wilson", "Maya Chen", "Nina Patel"],
        "summary": (
            "The launch campaign will open with a customer story. Sam will prepare email copy, "
            "and Maya will request approval for the quote before sending it to design."
        ),
        "overview": "Customer story selected as campaign anchor; copy and design workflows assigned.",
        "topics": [
            (0, "Campaign goals"),
            (360, "Creative direction"),
            (900, "Copy and approvals"),
            (1500, "Timeline"),
        ],
        "action_items": [
            ("Sam to write email copy for campaign launch", "Sam Wilson"),
            ("Maya to get customer quote approval", "Maya Chen"),
            ("Nina to brief design team on asset requirements", "Nina Patel"),
        ],
        "transcript": [
            (0, 44, "Sam Wilson", "Welcome everyone. The goal today is to align on creative direction and divide up the work so we can hit the launch date in three weeks."),
            (46, 92, "Maya Chen", "Quick recap on objectives â€” we want to drive 500 trial signups in the first two weeks. The campaign runs across email, LinkedIn, and the blog."),
            (95, 138, "Nina Patel", "What's the main message we're leading with? Feature-focused or outcome-focused?"),
            (140, 185, "Sam Wilson", "Outcome-focused. We tested both in the last campaign and outcome headlines had a 23% higher click-through rate."),
            (188, 232, "Maya Chen", "I spoke to the Acme team this week and they gave us a great quote about saving 90 minutes every Friday on their weekly recap. That's a very concrete outcome."),
            (235, 278, "Nina Patel", "That's a strong anchor for the campaign. Can we lead with that quote and build the visuals around it?"),
            (280, 325, "Sam Wilson", "I love that idea. A customer story opens the email, then we show the product doing exactly what it claims. Trust before features."),
            (328, 372, "Maya Chen", "I'll need written approval from Jordan at Acme before we use the quote publicly. I can email him today and usually get a turnaround in 24 hours."),
            (375, 418, "Sam Wilson", "Perfect. Maya, once you have approval send it to me and I'll work it into the email copy. Nina, can you brief the design team on the visual direction?"),
            (420, 462, "Nina Patel", "Yes. I'll put together a one-pager with the message hierarchy, the quote, and the target audience description. What's the asset deadline for design?"),
            (465, 505, "Sam Wilson", "Copy needs to be done by next Wednesday so design has a full week. That means I need the approved quote from Maya by Monday."),
            (508, 548, "Maya Chen", "I'll flag it as urgent in my email to Jordan. Should have it by end of day Friday at the latest."),
            (550, 590, "Nina Patel", "I'll schedule a brief with the design team for Tuesday morning so they're ready to go once copy is finalized."),
            (592, 630, "Sam Wilson", "Great. So to summarize â€” Maya gets quote approval by Friday, I deliver email copy by Wednesday, Nina briefs design Tuesday. Launch is in three weeks, we're on track."),
        ],
    },
    {
        "title": "Weekly team standup",
        "duration_minutes": 18,
        "participants": ["Alex Morgan", "Priya Sharma", "Jordan Lee"],
        "summary": (
            "Onboarding metrics are ready to review. Jordan will clarify the first-run copy "
            "while Alex checks the staging access blocker with platform engineering."
        ),
        "overview": "Quick status check; two blockers identified and assigned.",
        "topics": [
            (0, "Status updates"),
            (420, "Blockers"),
            (780, "Priorities for today"),
        ],
        "action_items": [
            ("Jordan to revise first-run onboarding copy", "Jordan Lee"),
            ("Alex to check staging access with platform engineering", "Alex Morgan"),
        ],
        "transcript": [
            (0, 38, "Alex Morgan", "Quick standup, let's keep it to 15 minutes. Priya, start us off."),
            (40, 85, "Priya Sharma", "Onboarding metrics are ready for review. Activation rate is at 61% for the past 7 days which is up from 54% last week. The main drop-off is still at step 3 of the first-run flow."),
            (88, 128, "Jordan Lee", "I've been looking at that drop-off. I think the copy at that step is confusing. It says 'configure your workspace' but users don't know what that means or why it matters."),
            (130, 170, "Alex Morgan", "Can you take a first pass at rewriting that copy today? Even just two or three alternatives we can test."),
            (172, 205, "Jordan Lee", "Yes, I'll have three options ready by noon."),
            (208, 248, "Priya Sharma", "My main blocker is staging access. I need to deploy the analytics fix but I don't have write access to the staging environment. I submitted a request last Thursday and haven't heard back."),
            (250, 290, "Alex Morgan", "That's on the platform engineering team. I'll follow up directly with Marcus today and get that unblocked."),
            (292, 330, "Priya Sharma", "Thank you. If I get access this morning I can have the fix deployed by end of day."),
            (332, 368, "Jordan Lee", "Anything else blocking anyone? I'm clear except for the copy work."),
            (370, 408, "Alex Morgan", "Nothing else from me. Let's check in again at 4pm if the access issue isn't resolved by then. Good work everyone."),
        ],
    },
    {
        "title": "Technical architecture review",
        "duration_minutes": 67,
        "participants": ["Diego Ramos", "Nina Patel", "Alex Morgan"],
        "summary": (
            "The first release will store meeting records and transcript segments in SQLite. "
            "Diego will add a transcript index, and Nina will plan the backup and restore check."
        ),
        "overview": "SQLite chosen for V1; schema finalized; indexing and backup tasks assigned.",
        "topics": [
            (0, "Database selection"),
            (600, "Schema design"),
            (1800, "Performance and indexing"),
            (2700, "Backup strategy"),
            (3600, "Security and wrap-up"),
        ],
        "action_items": [
            ("Diego to add index on transcript_lines(meeting_id, start_seconds)", "Diego Ramos"),
            ("Nina to plan and document backup and restore procedure", "Nina Patel"),
            ("Alex to review final schema before migration", "Alex Morgan"),
        ],
        "transcript": [
            (0, 55, "Alex Morgan", "Today we're reviewing the architecture for the transcript storage layer. The core question is whether SQLite is the right choice for V1 or if we should jump straight to Postgres."),
            (58, 112, "Diego Ramos", "My recommendation is SQLite for V1. The team has experience with it, there's no infrastructure overhead, and for the data volumes we're projecting in the first six months it will perform well."),
            (115, 162, "Nina Patel", "I agree with that for V1. The main risk I'd flag is if we need to support multiple concurrent write processes â€” SQLite's write locking could become a bottleneck."),
            (165, 215, "Diego Ramos", "For V1 we're single-process, so that's not an issue. We should document the migration path to Postgres clearly so when we need to make that move it's not a surprise."),
            (218, 265, "Alex Morgan", "Agreed. Let's proceed with SQLite and revisit at the end of Q1 based on actual usage. Diego, can you walk us through the schema proposal?"),
            (268, 340, "Diego Ramos", "Sure. The core tables are meetings, participants, meeting_participants as a junction table, transcript_lines, action_items, and topics. Meetings has the core metadata. Transcript_lines has meeting_id, speaker_name, text, start_seconds, and end_seconds."),
            (343, 390, "Nina Patel", "What's the data type for start_seconds and end_seconds? Float or integer?"),
            (392, 432, "Diego Ramos", "Float, to preserve millisecond precision from the transcript source. We can always round for display."),
            (435, 478, "Alex Morgan", "Makes sense. What about the action items â€” are those linked to specific transcript lines or just to the meeting?"),
            (480, 525, "Diego Ramos", "Just to the meeting for now. We could add a transcript_line_id foreign key later if we want to link action items to specific moments, but that adds complexity we don't need in V1."),
            (528, 572, "Nina Patel", "Smart. YAGNI. What about the topics table â€” is that AI-generated or user-editable?"),
            (575, 620, "Diego Ramos", "AI-generated from the transcript text in V1. User editing would come in V2. The table just stores the title and start_seconds so the UI can render chapter navigation."),
            (623, 668, "Alex Morgan", "Good. Performance â€” what indexes do we need on day one?"),
            (670, 725, "Diego Ramos", "At minimum a composite index on transcript_lines covering meeting_id and start_seconds. That's the hot query path for the transcript viewer. Everything else can wait until we see the query plans in production."),
            (728, 772, "Nina Patel", "What about full-text search on transcript text? Are we handling that at the database level or in application code?"),
            (775, 820, "Diego Ramos", "Application code for V1. SQLite FTS5 is an option but setting it up adds complexity. A simple LIKE query is fast enough for single-meeting search with a few hundred lines."),
            (823, 870, "Alex Morgan", "Agreed for now. Nina, what's your take on backup strategy?"),
            (872, 928, "Nina Patel", "For SQLite the simplest approach is a daily file copy to object storage. We should also test a restore procedure before launch â€” not just back up and hope. I'd suggest we document the restore steps and do a dry run."),
            (930, 975, "Diego Ramos", "Full agreement. A backup you've never tested is not a backup."),
            (978, 1025, "Alex Morgan", "Nina, can you own that â€” write up the procedure and schedule a restore test before we go live?"),
            (1027, 1065, "Nina Patel", "Yes, I'll have a document ready by end of next week and we can schedule the drill for the week after."),
            (1068, 1110, "Alex Morgan", "Great. Last topic â€” any security concerns with the schema?"),
            (1112, 1165, "Diego Ramos", "The main one is that transcript text can contain sensitive information. We should make sure the database file has restrictive filesystem permissions and we don't log raw transcript content in application logs."),
            (1168, 1210, "Nina Patel", "I'd also recommend we don't expose the SQLite file path in any error messages or API responses. Easy to miss but it's a common information leak."),
            (1213, 1255, "Alex Morgan", "Both noted. I'll add those as security checklist items before launch. Any other concerns?"),
            (1258, 1295, "Diego Ramos", "Nothing else from me. I'll open a ticket for the transcript index today and have it in the next PR."),
            (1298, 1340, "Alex Morgan", "Perfect. Nina on backup procedure, Diego on the index, and I'll do a final schema review before we run the migration. Good work, this was a thorough review."),
        ],
    },
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(Meeting).count():
            return
        now = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
        people: dict[str, Participant] = {}

        for index, data in enumerate(SEED_MEETINGS):
            # Participants
            participants = []
            for name in data["participants"]:
                people.setdefault(name, Participant(name=name))
                participants.append(people[name])

            # Meeting row
            meeting = Meeting(
                title=data["title"],
                meeting_date=now - timedelta(days=index),
                duration_seconds=data["duration_minutes"] * 60,
                summary=data["summary"],
                overview=data["overview"],
                participants=participants,
            )

            # Notebook metadata
            host, source, visibility = {
                2: ("Maya Chen", "upload", "workspace"),
                5: (DEMO_HOST, "voice_agent", "private"),
            }.get(index, (DEMO_HOST, "sample", "private"))
            db.add(NotebookMetadata(meeting=meeting, host_name=host, source=source, visibility=visibility))

            # Flush to get meeting.id before inserting related rows
            db.flush()

            for start, end, speaker, text in data["transcript"]:
                db.add(TranscriptLine(
                    meeting_id=meeting.id, speaker_name=speaker,
                    text=text, start_seconds=float(start), end_seconds=float(end),
                ))

            for action_text, assignee in data["action_items"]:
                db.add(ActionItem(
                    meeting_id=meeting.id, text=action_text,
                    assignee=assignee, completed=False,
                ))

            for start, title in data["topics"]:
                db.add(Topic(meeting_id=meeting.id, title=title, start_seconds=float(start)))

        db.commit()


if __name__ == "__main__":
    seed()
