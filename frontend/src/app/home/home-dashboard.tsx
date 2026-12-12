"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight, ArrowUp, CalendarCheck, CalendarDays, CalendarCog, ChevronRight, CircleHelp,
  FileText, Inbox, ListTodo, Settings2, Sparkles,
} from "lucide-react";
import { HomeSidebar, HomeToolbar, QuickStart, taskPreview } from "./home-controls";
import { HomeDialogs } from "./home-dialogs";
import { ACTIVITY, API_URL, meetingStamp } from "./home-data";
import type { Activity, Meeting, Panel } from "./home-data";
import styles from "./home.module.css";

function MeetingRows({ meetings, feed, open }: { meetings: Meeting[]; feed: boolean; open: (meeting: Meeting) => void }) {
  return (
    <ul className={styles.meetingList}>
      {meetings.slice(0, 5).map(meeting => (
        <li key={meeting.id}>
          <button className={styles.meetingRow} onClick={() => open(meeting)}>
            <span className={styles.meetingMark} aria-hidden="true">{feed ? <FileText size={17} /> : meeting.title.trim().charAt(0).toUpperCase()}</span>
            <span className={styles.meetingCopy}>
              <strong>{meeting.title}</strong>
              <small>{feed ? meeting.summary : meetingStamp(meeting.meeting_date)}</small>
            </span>
            {!feed && <span className={styles.duration}>{Math.round(meeting.duration_seconds / 60)} min</span>}
            <ChevronRight size={16} className={styles.rowArrow} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function HomeDashboard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [activity, setActivity] = useState<Activity>("Recent");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [question, setQuestion] = useState("");
  const [read, setRead] = useState(false);
  const [message, setMessage] = useState("");
  const activityRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch(`${API_URL}/meetings?sort=recent`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Meetings unavailable");
        const data: Meeting[] = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid meeting list");
        if (!controller.signal.aborted) { setMeetings(data); setStatus("ready"); }
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key !== "k" && key !== "j") return;
      event.preventDefault();
      if (key === "k") setPanel(current => current?.kind === "search" ? null : { kind: "search" });
      else setPanel(current => current?.kind === "ask" ? null : { kind: "ask", question: "" });
    }
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [message]);

  function showActivity(next: Activity) {
    setActivity(next);
    activityRef.current?.scrollIntoView({ block: "nearest" });
  }

  function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed) { setPanel({ kind: "ask", question: trimmed }); setQuestion(""); }
  }

  const summaries = meetings.filter(meeting => meeting.summary.trim());
  const onboarding = status === "ready" && !meetings.length;
  const unread = !read && summaries.length > 0;
  const isFeed = activity === "AI Feed";
  const rows = isFeed ? summaries : meetings;
  const settings = () => setPanel({ kind: "settings" });
  const assistant = [
    { title: "Daily Brief", description: summaries.length ? `From ${Math.min(3, summaries.length)} recent ${summaries.length === 1 ? "meeting" : "meetings"}` : "No brief yet", icon: FileText, onClick: () => setPanel({ kind: "brief" }) },
    { title: "Meeting Prep", description: "No calendar connected", icon: CalendarCheck, onClick: () => showActivity("Upcoming") },
    { title: "Tasks", description: "Action items and follow-ups", icon: ListTodo, onClick: () => setPanel(taskPreview) },
  ];

  return (
    <div className={styles.workspace}>
      <HomeSidebar open={setPanel} showActivity={showActivity} />
      <div className={styles.main}>
        <HomeToolbar open={setPanel} showActivity={showActivity} hasUpdates={unread} />
        <main className={styles.content}>
          {onboarding ? <QuickStart open={setPanel} showActivity={showActivity} /> : <>
            <div className={styles.greeting}>
              <h1>Welcome back, Sharthak<span>.</span></h1>
              <button className={styles.textLink} onClick={() => setPanel({
                kind: "preview", title: "Workspace help",
                description: "Choose a recent meeting to read its recap. Open search with Ctrl or Cmd + K, or ask Pip about your meetings with Ctrl or Cmd + J.",
              })}><CircleHelp size={16} /> Help</button>
            </div>
            <section className={styles.assistant} aria-labelledby="assistant-title">
              <div className={styles.sectionLine}>
                <h2 id="assistant-title"><Sparkles size={17} /> Personal Assistant</h2>
                <button className={styles.textLink} onClick={settings}><Settings2 size={16} /> Manage</button>
              </div>
              <div className={styles.assistantCards}>{assistant.map(({ title, description, icon: Icon, onClick }) => (
                <button key={title} className={styles.assistantCard} onClick={onClick}>
                  <span className={styles.cardIcon}><Icon size={20} /></span>
                  <span><strong>{title}</strong><small>{description}</small></span>
                  <ChevronRight size={16} className={styles.cardArrow} />
                </button>
              ))}</div>
            </section>
          </>}
          <section className={styles.activity} aria-label="Meeting activity" ref={activityRef}>
            <div className={styles.sectionLine}>
              <div className={styles.tabs} role="group" aria-label="Activity view">
                {ACTIVITY.map(tab => <button key={tab} aria-pressed={activity === tab} onClick={() => setActivity(tab)}>{tab}</button>)}
              </div>
              <button className={styles.textLink} onClick={settings} aria-label="Meeting settings" title="Meeting settings"><CalendarCog size={16} /><span>Meeting settings</span></button>
            </div>
            {activity === "Upcoming" ? (
              <div className={styles.empty}><CalendarDays size={26} /><h3>No upcoming meetings</h3><p>Calendar sync is coming soon.</p><button className={styles.secondary} onClick={settings}>Meeting preferences</button></div>
            ) : status === "loading" ? (
              <p className={styles.empty} role="status">Loading meetings…</p>
            ) : status === "error" ? (
              <div className={styles.empty} role="alert"><Inbox size={25} /><h3>Couldn’t load meetings</h3><p>Check that the Meetly API is running and try again.</p><button className={styles.secondary} onClick={() => setAttempt(value => value + 1)}>Try again</button></div>
            ) : rows.length ? (
              <>
                <MeetingRows meetings={rows} feed={isFeed} open={meeting => setPanel({ kind: "meeting", meeting })} />
                <Link className={styles.libraryLink} href="/meetings">View all meetings <ArrowRight size={16} /></Link>
              </>
            ) : (
              <div className={styles.empty}><Inbox size={25} /><h3>{isFeed ? "No meeting summaries yet" : "No recent meetings yet"}</h3></div>
            )}
          </section>
        </main>
        <div className={styles.dock}>
          {message && <p className={styles.toast} role="status">{message}</p>}
          <form className={styles.composer} onSubmit={ask}>
            <button type="button" className={styles.pipButton} onClick={() => setPanel({ kind: "ask", question: "" })} aria-label="Open Ask Pip" title="Open Ask Pip"><img src="/landing/pip.jpg" alt="" width={28} height={28} /></button>
            <input value={question} onChange={event => setQuestion(event.target.value)} aria-label="Ask about your meetings" placeholder="Ask about your meetings…" />
            <kbd>Ctrl J</kbd>
            <button className={styles.primary} disabled={!question.trim()} aria-label="Ask Pip"><ArrowUp size={18} /></button>
          </form>
        </div>
      </div>
      {panel && <HomeDialogs panel={panel} meetings={meetings} unread={unread} open={setPanel} close={() => setPanel(null)} markRead={() => setRead(true)} notify={setMessage} />}
    </div>
  );
}
