import { useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Clock3, Link2, X } from "lucide-react";
import { findMeetings, meetingDay, meetingStamp } from "./home-data";
import type { Meeting, Panel } from "./home-data";
import styles from "./home.module.css";
import searchStyles from "./search.module.css";
import { BrandMarks } from "./chat-brands";
import type { Brand } from "./chat-brands";

const connectorMarks: Record<string, Brand[]> = {
  Gmail: ["Gmail"],
  Slack: ["Slack"],
  "Email Assistant": ["Gmail"],
  "Slack Assistant": ["Slack"],
  "Connect your tools": ["Ashby", "Google Sheets", "Asana"],
  Zoom: ["Zoom"],
  Connectors: ["Gmail", "Slack", "Google Sheets", "Asana", "Zoom"],
};

type ModalProps = { title: string; close?: () => void; children: ReactNode };

function Modal({ title, close, children, className }: ModalProps & { className: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={className} aria-label={title}
      onCancel={event => { event.preventDefault(); close?.(); }}
      onClick={event => { if (event.target === event.currentTarget) close?.(); }}>
      {children}
    </dialog>
  );
}

export function WorkspaceDialog({ title, close, children }: ModalProps) {
  return (
    <Modal title={title} close={close} className={styles.dialog}>
      <div className={styles.dialogContent}>
        <header className={styles.dialogHeader}>
          <h2>{title}</h2>
          <button className={styles.iconButton} onClick={close} disabled={!close} aria-label="Close dialog"><X size={20} /></button>
        </header>
        {children}
      </div>
    </Modal>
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

function MeetingSearch({ meetings, pick, close }: {
  meetings: Meeting[]; pick: (meeting: Meeting) => void; close: () => void;
}) {
  const [query, setQuery] = useState("");
  const searching = Boolean(query.trim());
  const matches = searching ? findMeetings(meetings, query).slice(0, 6) : meetings.slice(0, 1);
  const status = searching
    ? matches.length ? "Matching meetings" : "No meetings match your search."
    : matches.length ? "Recent Meeting" : "Your library is empty.";
  return (
    <Modal title="Search meetings" close={close} className={searchStyles.dialog}>
      <header className={searchStyles.header}>
        <input type="search" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Search by title or keyword.." aria-label="Search by title or keyword" />
        <button className={styles.iconButton} onClick={close} aria-label="Close search"><X size={19} /></button>
      </header>
      <div className={searchStyles.results}>
        <p role="status">{status}</p>
        {matches.map(meeting => (
          <button className={searchStyles.result} key={meeting.id} onClick={() => pick(meeting)}>
            <span aria-hidden="true">{(meeting.host_name?.trim() || meeting.title).charAt(0).toUpperCase()}</span>
            <strong>{meeting.title}</strong>
            <time dateTime={meeting.meeting_date}>{meetingDay(meeting.meeting_date)}</time>
          </button>
        ))}
      </div>
    </Modal>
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
      return <MeetingSearch meetings={meetings} pick={pick} close={close} />;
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
