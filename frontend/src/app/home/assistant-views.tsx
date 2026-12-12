"use client";

import { ArrowRight, ArrowUp, CalendarCheck, CalendarDays, CalendarPlus, ChevronDown, ChevronRight, Copy, FileText, Layers, PenLine, Plus, Rss, Share, ThumbsDown, ThumbsUp, Video } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { API_URL, askMeetings, meetingStamp } from "./home-data";
import type { Meeting } from "./home-data";
import { WorkspaceDialog } from "./home-dialogs";
import { greeting, useWorkspace } from "./home-shell";
import { localDate } from "../meetings/notebook-data";
import { BrandMarks, brands } from "./chat-brands";
import briefStyles from "./daily-brief/brief.module.css";
import chatStyles from "./chat.module.css";
import s from "./home.module.css";

export function Composer({ label, submit, large = false, tools, id }: { label: string; submit: (text: string) => void; large?: boolean; tools?: ReactNode; id?: string }) {
  const [draft, setDraft] = useState("");
  function send() {
    if (!draft.trim()) return;
    submit(draft.trim());
    setDraft("");
  }
  return <form className={s.composer} data-large={large} onSubmit={event => { event.preventDefault(); send(); }}>
    {large ? <textarea id={id} rows={2} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} aria-label={label} placeholder={label}
      onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
      : <input id={id} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} aria-label={label} placeholder={label} />}
    <div className={s.composerActions}>{tools}<button type="submit" className={s.primary} disabled={!draft.trim()} aria-label="Send question"><ArrowUp size={19} /></button></div>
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
    <span className={s.meetingIcon}>{summaries ? <FileText size={17} /> : (meeting.host_name?.trim() || meeting.title).charAt(0).toUpperCase()}</span>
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
  const count = chat?.followUps?.length ?? 0;
  const latest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (count) latest.current?.scrollIntoView({ block: "nearest" });
  }, [chat?.id, count]);
  if (chat) return <div className={chatStyles.thread} aria-label="Conversation">
    <div className={chatStyles.messages} aria-live="polite">
      {[chat.question, ...(chat.followUps ?? [])].map((question, index, turns) => {
        const isGreeting = greeting.test(question);
        const found = isGreeting ? [] : askMeetings(recent, question);
        const previous = turns[index - 1];
        const results = !isGreeting && !found.length && previous && /^(and|what else|anything else|tell me more)\b/i.test(question) && !greeting.test(previous)
          ? askMeetings(recent, previous) : found;
        const text = isGreeting ? "Hey! How can I help?" : results.length ? "Here’s what I found in your meeting notes." : "I couldn’t find that in your meeting notes. Try a meeting title, topic, or participant.";
        return <ChatReply key={`${chat.id}-${index}`} question={question} text={text} meetings={results} />;
      })}
      <div ref={latest} className={chatStyles.scrollEnd} />
    </div>
    <div className={chatStyles.followUp}><Composer key={chat.id} id="home-ask-input" label="Ask a follow-up question or anything…" submit={ask} /></div>
  </div>;
  const today = localDate(new Date());
  const todayMeetings = recent.filter(meeting => localDate(new Date(meeting.meeting_date)) === today);
  return <div className={`${s.chatHome} ${chatStyles.landing}`} data-home-view="new">
    <h1>How can I help you today?</h1>
    <Composer id="home-ask-input" label="Ask, find, or tell me what to do next" submit={ask} large tools={<>
      <Link href="/meetings?add=1" className={s.iconButton} title="Add meeting" aria-label="Add meeting"><Plus size={21} /></Link>
      <button type="button" className={s.iconButton} onClick={() => connector("Connectors")} title="Connectors" aria-label="Open connectors"><Layers size={19} /></button>
    </>} />
      <div className={s.tiles}>
        <button onClick={() => connector("Gmail")}><BrandMarks names={["Gmail"]} /><strong>Connect Gmail</strong><small>Sort &amp; draft replies</small></button>
        <button onClick={() => connector("Connect your tools")}><BrandMarks names={["Ashby", "Google Sheets", "Asana"]} /><strong>Connect your tools</strong><small>Stay on top of hiring</small></button>
        <button onClick={() => connector("Zoom")}><BrandMarks names={["Zoom"]} /><strong>Connect Zoom</strong><small>Capture every call</small></button>
        <Link href="/meetings"><Video size={20} /><strong>Recent meetings</strong><small>{recent.length} {recent.length === 1 ? "meeting" : "meetings"}</small></Link>
      </div>
      <section className={s.recent}><header><h2>{todayMeetings.length ? "Today" : "Recent meetings"}</h2><Link href="/meetings">Browse all <ArrowRight size={14} /></Link></header>
        <MeetingStatus />
        {state === "ready" && (recent.length ? <Feed meetings={(todayMeetings.length ? todayMeetings : recent).slice(0, 3)} /> : <p className={s.hint}>Saved meetings will appear here.</p>)}
      </section>
  </div>;
}

function ChatReply({ question, text, meetings }: { question: string; text: string; meetings: Meeting[] }) {
  const [vote, setVote] = useState<"up" | "down">();
  const [status, setStatus] = useState("");
  const fullText = [text, ...meetings.map(meeting => `${meeting.title}\n${meeting.summary}`)].join("\n\n");
  function save() {
    const url = URL.createObjectURL(new Blob([fullText], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "meetly-reply.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Reply downloaded.");
  }
  async function copy() {
    try { await navigator.clipboard.writeText(fullText); setStatus("Reply copied."); }
    catch { setStatus("Couldn’t copy the reply."); }
  }
  return <article className={chatStyles.turn}>
    <p className={chatStyles.prompt}>{question}</p>
    <div className={chatStyles.reply}>
      <p>{text}</p>
      {meetings.length > 0 && <Feed meetings={meetings} summaries />}
      <div className={chatStyles.replyActions}>
        <button type="button" onClick={save} aria-label="Download reply" title="Download reply"><Share size={16} /></button>
        <button type="button" onClick={copy} aria-label="Copy reply" title="Copy reply"><Copy size={16} /></button>
        <button type="button" onClick={() => setVote(vote === "up" ? undefined : "up")} aria-label="Helpful reply" aria-pressed={vote === "up"}><ThumbsUp size={16} /></button>
        <button type="button" onClick={() => setVote(vote === "down" ? undefined : "down")} aria-label="Unhelpful reply" aria-pressed={vote === "down"}><ThumbsDown size={16} /></button>
        {status && <small role="status">{status}</small>}
      </div>
    </div>
  </article>;
}

const briefPeriods: Record<string, string> = { "0": "Today", "1": "Yesterday", "6": "Last 7 days" };

export function DailyBrief() {
  const { meetings, state, connector } = useWorkspace();
  const [period, setPeriod] = useState("0");
  const [question, setQuestion] = useState("");
  const periodPicker = useRef<HTMLSelectElement>(null);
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
  return <div className={briefStyles.page}>
    <h1 className={briefStyles.badge}><span className={briefStyles.rss}><Rss size={16} /></span>Daily Brief</h1>
    <header className={briefStyles.header}>
      <span className={briefStyles.rss}><Rss size={18} /></span>
      <div>
        <h2>Daily Brief</h2>
        <div className={briefStyles.period}>
          <span aria-hidden="true">{briefPeriods[period]}<ChevronDown size={14} /></span>
          <select ref={periodPicker} aria-label="Brief period" value={period}
            onChange={event => { setPeriod(event.target.value); setQuestion(""); }}>
            {Object.entries(briefPeriods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <button className={briefStyles.edit} aria-label="Edit brief period" title="Edit brief period"
        onClick={() => { periodPicker.current?.focus(); periodPicker.current?.showPicker?.(); }}><PenLine size={18} /></button>
    </header>
    <div className={briefStyles.content}><MeetingStatus />
      {state === "ready" && (entries.length ? <Feed meetings={entries} summaries /> : <section className={briefStyles.empty}>
        <span><FileText size={22} /></span>
        <h2>{period === "0" ? "No daily brief yet" : "No brief for this period"}</h2>
        <p>Connect Slack and email for context beyond meetings</p>
        <div className={briefStyles.connectors}>
          {(["Slack", "Gmail"] as const).map(name => <button key={name} onClick={() => connector(name)}>
            <img src={brands[name]} width={20} height={20} alt="" />Connect {name}
          </button>)}
        </div>
      </section>)}
      {question && <Answers question={question} meetings={entries} />}
    </div>
    <div className={briefStyles.bottom}><Composer label="Ask about this brief" submit={setQuestion} /></div>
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
