import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { FileText, X } from "lucide-react";
import { API_URL } from "../home/home-data";
import { defaultMeetingTime, meetingDetails, SOURCES, VISIBILITIES } from "./notebook-data";
import type { Channel, NotebookMeeting } from "./notebook-data";
import styles from "./notebook.module.css";

export function NotebookDialog({ title, close, children }: { title: string; close?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="notebook-dialog-title"
      onCancel={event => { event.preventDefault(); close?.(); }} onClick={event => { if (event.target === event.currentTarget) close?.(); }}>
      <div className={styles.dialogInner}>
        <header className={styles.dialogTitle}>
          <h2 id="notebook-dialog-title">{title}</h2>
          <button className={styles.icon} onClick={close} disabled={!close} aria-label="Close dialog"><X size={19} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function AddMeetingDialog({ close, saved }: { close: () => void; saved: (meeting: NotebookMeeting) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title")).trim();
    const names = String(data.get("participants")).split(",").map(name => name.trim()).filter(Boolean);
    if (!title) { setError("Enter a meeting title."); return; }
    if (names.length > 30 || names.some(name => name.length > 100)) { setError("Enter up to 30 participant names of 100 characters each."); return; }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/meetings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          meeting_date: data.get("date"),
          duration_seconds: Number(data.get("minutes")) * 60,
          participant_names: names,
          summary: data.get("summary"),
          visibility: data.get("visibility"),
        }),
      });
      if (!response.ok) throw new Error("Meeting save failed");
      saved(await response.json());
    } catch { setError("Couldn’t save the meeting. Check the API connection and try again."); }
    finally { setSaving(false); }
  }
  return (
    <NotebookDialog title="Add meeting" close={saving ? undefined : close}>
      <form className={styles.form} onSubmit={submit}>
        <label>Meeting title<input name="title" autoFocus required maxLength={160} placeholder="e.g. Product launch check-in" /></label>
        <div className={styles.formRow}>
          <label>Date and time<input type="datetime-local" name="date" required defaultValue={defaultMeetingTime()} /></label>
          <label>Duration (minutes)<input type="number" name="minutes" min={0} max={1440} required defaultValue={30} /></label>
        </div>
        <label>Participants<input name="participants" placeholder="Full names, separated by commas" /></label>
        <label>Summary<textarea name="summary" rows={3} maxLength={8000} placeholder="Add decisions, notes, and follow-ups from the call" /></label>
        <label>Notebook visibility<select name="visibility"><option value="private">Private</option><option value="workspace">Workspace</option></select></label>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <footer className={styles.formActions}><button type="button" onClick={close} className={styles.secondary} disabled={saving}>Cancel</button>
          <button className={styles.primary} disabled={saving}>{saving ? "Saving…" : "Save meeting"}</button></footer>
      </form>
    </NotebookDialog>
  );
}

export function RecapDialog({ meeting, close }: { meeting: NotebookMeeting; close: () => void }) {
  return (
    <NotebookDialog title={meeting.title} close={close}>
      <p className={styles.recapMeta}>{meetingDetails(meeting)}</p>
      <p className={styles.recapMeta}>{SOURCES[meeting.source]} · {VISIBILITIES[meeting.visibility]}</p>
      {meeting.participants.length > 0 && <p className={styles.recapMeta}>Participants · {meeting.participants.map(person => person.name).join(", ")}</p>}
      <section className={styles.recap}><h3><FileText size={17} />Meeting summary</h3><p>{meeting.summary || "This meeting doesn’t have a summary yet."}</p></section>
    </NotebookDialog>
  );
}

export function ChannelDialog({ close, create }: { close: () => void; create: (name: string) => string | undefined }) {
  const [error, setError] = useState("");
  return (
    <NotebookDialog title="Create channel" close={close}>
      <form className={styles.form} onSubmit={event => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name")).trim();
        setError(create(name) ?? "");
      }}>
        <label>Channel name<input name="name" autoFocus required maxLength={64} placeholder="e.g. Product launches" /></label>
        <p className={styles.recapMeta}>Personal channels are saved in this browser.</p>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <footer className={styles.formActions}><button className={styles.primary}>Create channel</button></footer>
      </form>
    </NotebookDialog>
  );
}

export function AssignDialog({ channels, close, assign }: { channels: Channel[]; close: () => void; assign: (name: string) => boolean }) {
  const [error, setError] = useState(false);
  return (
    <NotebookDialog title="Add to channel" close={close}>
      <form className={styles.form} onSubmit={event => {
        event.preventDefault();
        setError(!assign(String(new FormData(event.currentTarget).get("channel"))));
      }}>
        <label>Channel<select name="channel">{channels.map(channel => <option key={channel.name}>{channel.name}</option>)}</select></label>
        {error && <p role="alert" className={styles.formError}>Couldn’t save the channel in this browser.</p>}
        <footer className={styles.formActions}><button className={styles.primary}>Add selected meetings</button></footer>
      </form>
    </NotebookDialog>
  );
}
