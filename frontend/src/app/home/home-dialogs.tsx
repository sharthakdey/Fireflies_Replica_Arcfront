import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Clock3, Link2, Search, X } from "lucide-react";
import { findMeetings, meetingStamp } from "./home-data";
import type { Meeting, Panel } from "./home-data";
import styles from "./home.module.css";
import { BrandMarks } from "./chat-brands";
import type { Brand } from "./chat-brands";

const connectorMarks: Record<string, Brand[]> = {
  Gmail: ["Gmail"],
  "Email Assistant": ["Gmail"],
  "Slack Assistant": ["Slack"],
  "Connect your tools": ["Ashby", "Google Sheets", "Asana"],
  Zoom: ["Zoom"],
  Connectors: ["Gmail", "Slack", "Google Sheets", "Asana", "Zoom"],
};

export function WorkspaceDialog({ title, close, children }: { title: string; close?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="home-dialog-title"
      onCancel={event => { event.preventDefault(); close?.(); }}
      onClick={event => { if (event.target === event.currentTarget) close?.(); }}>
      <div className={styles.dialogContent}>
        <header className={styles.dialogHeader}>
          <h2 id="home-dialog-title">{title}</h2>
          <button className={styles.iconButton} onClick={close} disabled={!close} aria-label="Close dialog"><X size={20} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Results({ meetings, pick }: { meetings: Meeting[]; pick: (meeting: Meeting) => void }) {
  return <div className={styles.results}>{meetings.map(meeting => (
    <button key={meeting.id} onClick={() => pick(meeting)}>
      <span><strong>{meeting.title}</strong><small>{meetingStamp(meeting.meeting_date)}</small></span>
      <ChevronRight size={17} />
    </button>
  ))}</div>;
}

function SearchPane({ meetings, pick }: { meetings: Meeting[]; pick: (meeting: Meeting) => void }) {
  const [query, setQuery] = useState("");
  const matches = findMeetings(meetings, query).slice(0, 6);
  return (
    <>
      <label className={styles.dialogInput}>
        <Search size={18} /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by title, keyword or participant" aria-label="Search by title, keyword or participant" />
      </label>
      <p className={styles.hint} role="status">{query.trim() ? matches.length ? "Matching meetings" : "No meetings match your search." : meetings.length ? "Recent meetings" : "Your library is empty."}</p>
      <Results meetings={matches} pick={pick} />
    </>
  );
}

const preferenceKey = "meetly-meeting-preferences";
const preferenceFields = [
  { name: "autoJoin", label: "Auto-join calendar meetings", options: ["When invited", "All meetings", "Off"] },
  { name: "recaps", label: "Send recap emails to", options: ["Only me", "Meeting participants", "Nobody"] },
  { name: "privacy", label: "Default meeting visibility", options: ["Private", "Workspace"] },
  { name: "language", label: "Transcript language", options: ["English", "Hindi", "Spanish", "French"] },
];

function SettingsPane({ saved }: { saved: () => void }) {
  const [preferences, setPreferences] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(preferenceKey) ?? "{}") ?? {}; }
    catch { return {}; }
  });
  const [error, setError] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preferences));
      saved();
    } catch { setError(true); }
  }
  return (
    <form className={styles.settingsForm} onSubmit={save}>
      <p className={styles.hint}>Demo preferences are saved in this browser.</p>
      {preferenceFields.map(({ name, label, options }) => (
        <label key={name}>{label}<select value={options.includes(preferences[name]) ? preferences[name] : options[0]}
          onChange={event => setPreferences(previous => ({ ...previous, [name]: event.target.value }))}>
          {options.map(option => <option key={option}>{option}</option>)}
        </select></label>
      ))}
      {error && <p role="alert">Browser storage is unavailable.</p>}
      <button className={styles.primary}>Save preferences</button>
    </form>
  );
}

function InvitePane() {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const url = new URL("/home", window.location.origin).href;
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setCopyError(false); }
    catch { setCopyError(true); }
  }
  return (
    <>
      <p>Team invites are coming soon. This is the URL of the current workspace preview.</p>
      <div className={styles.dialogInput}><input aria-label="Workspace preview link" readOnly value={url} onFocus={event => event.target.select()} />
        <button className={styles.secondary} onClick={copy}><Link2 size={15} /> Copy link</button></div>
      {(copied || copyError) && <p className={styles.hint} role="status">{copyError ? "Select the URL to copy it manually." : "Workspace link copied."}</p>}
    </>
  );
}

type DialogProps = {
  panel: Panel;
  meetings: Meeting[];
  unread: boolean;
  open: (panel: Panel) => void;
  close: () => void;
  markRead: () => void;
  notify: (message: string) => void;
};

export function HomeDialogs({ panel, meetings, unread, open, close, markRead, notify }: DialogProps) {
  const pick = (meeting: Meeting) => open({ kind: "meeting", meeting });
  const summaries = meetings.filter(meeting => meeting.summary.trim());
  const libraryLink = <Link className={styles.textLink} href="/meetings">Browse meetings <ChevronRight size={15} /></Link>;
  let title: string;
  let content: ReactNode;
  switch (panel.kind) {
    case "meeting":
      title = panel.meeting.title;
      content = <>
        <p className={styles.meta}><Clock3 size={16} />{meetingStamp(panel.meeting.meeting_date)} · {Math.round(panel.meeting.duration_seconds / 60)} min</p>
        {panel.meeting.participants.length > 0 && <p className={styles.hint}>{panel.meeting.participants.map(person => person.name).join(", ")}</p>}
        <div className={styles.recap}><h3>Meeting summary</h3><p>{panel.meeting.summary || "This meeting has no summary yet."}</p></div>
        {libraryLink}
      </>;
      break;
    case "search":
      title = "Search meetings";
      content = <SearchPane meetings={meetings} pick={pick} />;
      break;
    case "notifications":
      title = "Notifications";
      content = <>
        <div className={styles.sectionLine}><h3>Meeting recaps</h3><button className={styles.textLink} onClick={markRead} disabled={!unread}>Mark all as read</button></div>
        {summaries.length ? <Results meetings={summaries.slice(0, 5)} pick={pick} /> : <p>You’re all caught up.</p>}
      </>;
      break;
    case "invite":
      title = "Invite teammates";
      content = <InvitePane />;
      break;
    case "settings":
      title = "Meeting settings";
      content = <SettingsPane saved={() => { close(); notify("Meeting preferences saved."); }} />;
      break;
    case "analytics": {
      const participants = new Set(meetings.flatMap(meeting => meeting.participants.map(person => person.id))).size;
      const minutes = Math.round(meetings.reduce((total, meeting) => total + meeting.duration_seconds, 0) / 60);
      title = "Workspace activity";
      content = <dl className={styles.stats}><div><dt>Meetings</dt><dd>{meetings.length}</dd></div><div><dt>Participants</dt><dd>{participants}</dd></div><div><dt>Minutes captured</dt><dd>{minutes}</dd></div></dl>;
      break;
    }
    case "preview":
      title = panel.title;
      content = <>{connectorMarks[title] && <BrandMarks names={connectorMarks[title]} />}<p>{panel.description}</p>{libraryLink}</>;
      break;
  }
  return <WorkspaceDialog key={panel.kind} title={title} close={close}>{content}</WorkspaceDialog>;
}
