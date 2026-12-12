"use client";

import { ArrowRight, ArrowUp, CalendarCheck, CalendarDays, CalendarPlus, ChevronRight, FileText, Layers, Mail, MessageSquare, Plus, Rss, Video } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { API_URL, askMeetings, meetingStamp } from "./home-data";
import type { Meeting } from "./home-data";
import { WorkspaceDialog } from "./home-dialogs";
import { useWorkspace } from "./home-shell";
import { localDate } from "../meetings/notebook-data";
import s from "./home.module.css";

export function Composer({ label, submit, large = false, tools }: { label: string; submit: (text: string) => void; large?: boolean; tools?: ReactNode }) {
  const [draft, setDraft] = useState("");
  function send() {
    if (!draft.trim()) return;
    submit(draft.trim());
    setDraft("");
  }
  return <form className={s.composer} data-large={large} onSubmit={event => { event.preventDefault(); send(); }}>
    {large ? <textarea id="home-ask-input" rows={2} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} aria-label={label} placeholder={label}
      onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
      : <input maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} aria-label={label} placeholder={label} />}
    <div className={s.composerActions}>{tools}<button className={s.primary} disabled={!draft.trim()} aria-label="Send question"><ArrowUp size={19} /></button></div>
  </form>;
}

export function ToolTitle({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return <div className={s.toolTitle}><h1><Icon size={17} />{title}</h1></div>;
}

export function Empty({ icon: Icon, title, description, children }: { icon: LucideIcon; title: string; description?: string; children?: ReactNode }) {
  return <div className={s.empty}><span><Icon size={23} /></span><h2>{title}</h2>{description && <p>{description}</p>}{children && <div className={s.emptyActions}>{children}</div>}</div>;
}

function Feed({ meetings, summaries = false }: { meetings: Meeting[]; summaries?: boolean }) {
  const { pick } = useWorkspace();
  return <div className={s.feed}>{meetings.map(meeting => <button className={s.meeting} key={meeting.id} onClick={() => pick(meeting)}>
    <span className={s.meetingIcon}>{summaries ? <FileText size={17} /> : meeting.title[0].toUpperCase()}</span>
    <span><strong>{meeting.title}</strong><small>{meetingStamp(meeting.meeting_date)}</small>{summaries && <p>{meeting.summary}</p>}</span><ChevronRight size={16} />
  </button>)}</div>;
}

function Answers({ question, meetings }: { question: string; meetings: Meeting[] }) {
  const results = askMeetings(meetings, question);
  return <section className={s.answers} aria-live="polite">
    <p className={s.question}>{question}</p>
    <p className={s.answerLead}><img src="/landing/pip.jpg" alt="" width={27} height={27} />{results.length ? "From your saved meeting notes" : "No matching summaries. Try a meeting title, person, or topic."}</p>
    <Feed meetings={results} summaries />
  </section>;
}

function MeetingStatus() {
  const { state, reload } = useWorkspace();
  if (state === "loading") return <p className={s.hint} role="status">Loading meetings…</p>;
  if (state === "error") return <p className={s.hint} role="alert">Couldn’t load meetings. <button className={s.secondary} onClick={reload}>Try again</button></p>;
  return null;
}

export function ChatHome() {
  const { meetings, state, chat, ask, connector } = useWorkspace();
  const recent = meetings.filter(meeting => new Date(meeting.meeting_date).getTime() <= Date.now());
  const label = "Ask about a meeting, decision, or follow-up";
  return <div className={s.chatHome}>
    <h1>How can I help with your meetings?</h1>
    {chat && <Answers question={chat.question} meetings={recent} />}
    <Composer label={label} submit={ask} large tools={<>
      <Link href="/meetings?add=1" className={s.iconButton} title="Add meeting" aria-label="Add meeting"><Plus size={21} /></Link>
      <button type="button" className={s.iconButton} onClick={() => connector("Connectors")} title="Connectors" aria-label="Open connectors"><Layers size={19} /></button>
    </>} />
    {!chat && <>
      <div className={s.tiles}>
        <button onClick={() => connector("Email Assistant")}><Mail size={20} /><strong>Email Assistant</strong><small>Connect your inbox</small></button>
        <button onClick={() => connector("Connect your tools")}><Layers size={20} /><strong>Connect your tools</strong><small>Explore integrations</small></button>
        <Link href="/home/meeting-prep"><CalendarCheck size={20} /><strong>Meeting Prep</strong><small>Get ready for a call</small></Link>
        <Link href="/meetings"><Video size={20} /><strong>Recent meetings</strong><small>{recent.length} {recent.length === 1 ? "meeting" : "meetings"}</small></Link>
      </div>
      <section className={s.recent}><header><h2>Recent meetings</h2><Link href="/meetings">Browse all <ArrowRight size={14} /></Link></header>
        <MeetingStatus />
        {state === "ready" && (recent.length ? <Feed meetings={recent.slice(0, 3)} /> : <p className={s.hint}>Saved meetings will appear here.</p>)}
      </section>
    </>}
  </div>;
}

export function DailyBrief() {
  const { meetings, state, connector } = useWorkspace();
  const [period, setPeriod] = useState("0");
  const [question, setQuestion] = useState("");
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - Number(period));
  const from = localDate(start);
  const to = period === "1" ? from : localDate(now);
  const entries = meetings.filter(meeting => {
    const date = new Date(meeting.meeting_date);
    const day = localDate(date);
    return day >= from && day <= to && date <= now && meeting.summary.trim();
  });
  return <div className={s.toolPage}>
    <ToolTitle icon={Rss} title="Daily Brief" />
    <div className={s.toolHeader}><span><Rss size={22} /></span><label>Brief period<select aria-label="Brief period" value={period} onChange={event => { setPeriod(event.target.value); setQuestion(""); }}>
      <option value="0">Today</option><option value="1">Yesterday</option><option value="6">Last 7 days</option>
    </select></label></div>
    <div className={s.toolContent}><MeetingStatus />
      {state === "ready" && (entries.length ? <Feed meetings={entries} summaries /> : <Empty icon={FileText} title="No brief for this period" description="Choose another period or add a meeting summary.">
        <Link className={s.secondary} href="/meetings">Browse meetings</Link><button className={s.secondary} onClick={() => connector("Connectors")}>Connectors</button>
      </Empty>)}
      {question && <Answers question={question} meetings={entries} />}
    </div>
    <div className={s.bottom}><Composer label="Ask about this brief" submit={setQuestion} /></div>
  </div>;
}

function ScheduleDialog({ close, saved }: { close: () => void; saved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date"));
    if (new Date(date).getTime() <= Date.now()) { setError("Choose a time in the future."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch(`${API_URL}/meetings`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        title: String(data.get("title")).trim(), meeting_date: date, duration_seconds: Number(data.get("minutes")) * 60,
        participant_names: String(data.get("people")).split(",").map(name => name.trim()).filter(Boolean),
      }) });
      if (!response.ok) throw new Error("Save failed");
      saved();
    } catch { setError("Couldn’t save the meeting. Check the details and try again."); }
    finally { setBusy(false); }
  }
  return <WorkspaceDialog title="Schedule meeting" close={busy ? undefined : close}><form className={s.form} onSubmit={save}>
    <label>Meeting title<input name="title" maxLength={160} required autoFocus /></label>
    <label>Date and time<input name="date" type="datetime-local" required /></label>
    <label>Duration (minutes)<input name="minutes" type="number" min={1} max={1440} defaultValue={30} required /></label>
    <label>Participants<input name="people" placeholder="Names separated by commas" /></label>
    <p className={s.hint}>Saved to Meetly for preparation.</p>{error && <p className={s.error} role="alert">{error}</p>}
    <button className={s.primary} disabled={busy}>{busy ? "Saving…" : "Save upcoming meeting"}</button>
  </form></WorkspaceDialog>;
}

export function MeetingPrep({ openSchedule }: { openSchedule: boolean }) {
  const router = useRouter();
  const { meetings, state, reload } = useWorkspace();
  const [schedule, setSchedule] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [question, setQuestion] = useState("");
  const [notes, setNotes] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  useEffect(() => {
    try { setNotes(JSON.parse(localStorage.getItem("meetly-prep-notes") ?? "{}") ?? {}); } catch {}
  }, []);
  useEffect(() => {
    if (!openSchedule) return;
    setSchedule(true);
    router.replace("/home/meeting-prep", { scroll: false });
  }, [openSchedule, router]);
  const now = Date.now();
  const upcoming = meetings.filter(meeting => new Date(meeting.meeting_date).getTime() > now).reverse();
  const current = upcoming.find(meeting => meeting.id === selected) ?? upcoming[0];
  const related = meetings.filter(meeting => new Date(meeting.meeting_date).getTime() <= now && meeting.summary.trim() &&
    (!current || meeting.participants.some(person => current.participants.some(member => member.id === person.id))));
  function addNote(text: string) {
    if (!current) return;
    const next = { ...notes, [current.id]: [...(notes[current.id] ?? []), text] };
    try { localStorage.setItem("meetly-prep-notes", JSON.stringify(next)); setNotes(next); setError(""); }
    catch { setError("Couldn’t save the talking point in this browser."); }
  }
  return <div className={s.prep}>
    <div className={s.toolPage}><ToolTitle icon={CalendarCheck} title="Meeting Prep" />
      <div className={s.toolContent}><MeetingStatus />
        {state === "ready" && (current ? <section className={s.prepDetails}>
          <header><h2>{current.title}</h2><p>{meetingStamp(current.meeting_date)}</p></header>
          {current.participants.length > 0 && <p className={s.hint}>{current.participants.map(person => person.name).join(", ")}</p>}
          <h3>Related meeting notes</h3>
          {related.length ? <Feed meetings={related.slice(0, 3)} summaries /> : <p className={s.hint}>No saved summaries with these participants yet.</p>}
          <h3>Talking points</h3>
          {(notes[current.id] ?? []).length > 0 && <ul>{notes[current.id].map((note, i) => <li key={i}>{note}</li>)}</ul>}
          <Composer label="Add a talking point" submit={addNote} />{error && <p role="alert" className={s.error}>{error}</p>}
        </section> : <Empty icon={CalendarCheck} title="Nothing to prepare for yet" description="Schedule a meeting to gather notes from earlier conversations and save talking points.">
          <button className={s.primary} onClick={() => setSchedule(true)}><Plus size={17} />Schedule meeting</button>
        </Empty>)}
        {question && <Answers question={question} meetings={related} />}
      </div>
      <div className={s.bottom}><Composer label="Ask about related meetings" submit={setQuestion} /></div>
    </div>
    <aside className={s.upcoming} aria-label="Upcoming meetings"><header><h2>Upcoming</h2><button className={s.iconButton} aria-label="Add upcoming meeting" onClick={() => setSchedule(true)}><CalendarPlus size={18} /></button></header>
      {upcoming.length ? upcoming.map(meeting => <button key={meeting.id} aria-pressed={current?.id === meeting.id} onClick={() => { setSelected(meeting.id); setQuestion(""); }}><strong>{meeting.title}</strong><small>{meetingStamp(meeting.meeting_date)}</small></button>)
        : state === "ready" && <div className={s.upcomingEmpty}><CalendarDays size={21} /><p>No upcoming meetings</p></div>}
    </aside>
    {schedule && <ScheduleDialog close={() => setSchedule(false)} saved={() => { setSchedule(false); reload(); }} />}
  </div>;
}
