"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Check, FileText, Plus, Sparkles, Trash2, Upload, Users, X } from "lucide-react";
import { API_URL } from "../home/home-data";
import { defaultMeetingTime, meetingDetails, SOURCES, VISIBILITIES } from "./notebook-data";
import type { Channel, NotebookMeeting } from "./notebook-data";
import { extractTranscriptFile, transcriptFileTypes } from "./transcript-file";
import styles from "./notebook.module.css";

/* ── Base dialog wrapper ──────────────────────────────────────────────────── */
export function NotebookDialog({
  title, close, children,
}: { title: string; close?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref} className={styles.dialog}
      aria-labelledby="notebook-dialog-title"
      onCancel={e => { e.preventDefault(); close?.(); }}
      onClick={e => { if (e.target === e.currentTarget) close?.(); }}
    >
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

/* ── Parse pasted transcript ──────────────────────────────────────────────── */
function parseTranscript(raw: string) {
  type Line = { speaker_name: string; text: string; start_seconds: number; end_seconds: number };
  const lines: Line[] = [];
  let speaker = "Speaker", text = "", start = 0, idx = 0;

  const flush = () => { if (text.trim()) lines.push({ speaker_name: speaker, text: text.trim(), start_seconds: start, end_seconds: start + 30 }); };

  for (const row of raw.split("\n")) {
    const r = row.trim();
    if (!r) continue;
    const tsMatch = r.match(/^\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?\s*(.*)/);
    if (tsMatch) {
      flush();
      const [, h, m, s, rest] = tsMatch;
      start = s ? +h * 3600 + +m * 60 + +s : +h * 60 + +m;
      const spMatch = rest.match(/^([^:]{2,40}):\s*(.+)/);
      if (spMatch) { speaker = spMatch[1].trim(); text = spMatch[2].trim(); }
      else text = rest.trim();
    } else {
      const spMatch = r.match(/^([^:]{2,40}):\s*(.+)/);
      if (spMatch) { flush(); speaker = spMatch[1].trim(); text = spMatch[2].trim(); start = idx * 30; }
      else text += (text ? " " : "") + r;
    }
    idx++;
  }
  flush();
  return lines;
}

/* ── Shared input style ───────────────────────────────────────────────────── */
const inp: React.CSSProperties = { width: "100%", minWidth: 0, padding: "7px 9px", border: "1px solid var(--line)", borderRadius: 6, background: "var(--app-raised)", color: "var(--ink)", fontSize: 13, lineHeight: "20px", fontFamily: "inherit" };
const tagStyle: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 8px", borderRadius: 20, background: "var(--tint)", color: "var(--violet)", fontSize: 12, lineHeight: "18px" };
const tagBtn: React.CSSProperties = { display: "grid", placeItems: "center", padding: 0, border: 0, background: "transparent", color: "var(--violet)", cursor: "pointer" };
// The existing AI endpoint analyzes only the first 12,000 characters.
const analysisTextLimit = 12_000;

/* ── Add Meeting Dialog ───────────────────────────────────────────────────── */
export function AddMeetingDialog({ close, saved, startWithTranscript = false }: {
  close: () => void;
  saved: (m: NotebookMeeting) => void;
  startWithTranscript?: boolean;
}) {
  const [tab, setTab] = useState<"form" | "paste">(startWithTranscript ? "paste" : "form");
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [parsedLines, setParsedLines] = useState<ReturnType<typeof parseTranscript>>([]);
  const [aiResult, setAiResult] = useState<any>(null);
  const busy = saving || analyzing || uploading;

  // Form field refs for pre-filling after AI analysis
  const titleRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  function handlePaste(text: string) {
    setPastedText(text);
    setParsedLines(text.trim() ? parseTranscript(text) : []);
    setAiResult(null); // clear previous AI result when text changes
  }

  async function readUpload(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      handlePaste(await extractTranscriptFile(file));
      setFileName(file.name);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not read the transcript file.");
    } finally {
      setUploading(false);
    }
  }

  async function analyzeWithAI() {
    if (!pastedText.trim() || busy) return;
    setAnalyzing(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/ai/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pastedText }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "AI analysis failed");
      }
      const result = await res.json();
      setAiResult(result);
      // Pre-fill form fields
      if (titleRef.current && result.title) titleRef.current.value = result.title;
      if (summaryRef.current && result.summary) summaryRef.current.value = result.summary;
      if (pastedText.length <= analysisTextLimit && result.transcript_lines?.length) {
        setParsedLines(result.transcript_lines);
      }
    } catch (e: any) {
      setError(e.message || "AI analysis failed. Check your GROQ_API_KEY.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    const names = aiResult?.participants?.length
      ? aiResult.participants
      : String(data.get("participants") ?? "").split(",").map((n: string) => n.trim()).filter(Boolean);
    if (!title) { setError("Enter a meeting title."); return; }
    setSaving(true); setError("");
    try {
      // Build meeting date — use AI result if available
      let meeting_date = data.get("date") as string;
      if (!meeting_date && aiResult?.meeting_date) meeting_date = aiResult.meeting_date;

      const res = await fetch(`${API_URL}/meetings`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          meeting_date: meeting_date || new Date().toISOString(),
          duration_seconds: aiResult?.duration_minutes
            ? aiResult.duration_minutes * 60
            : Number(data.get("minutes") || 30) * 60,
          participant_names: names,
          summary: String(data.get("summary") ?? aiResult?.summary ?? ""),
          visibility: String(data.get("visibility") ?? "private"),
        }),
      });
      if (!res.ok) throw new Error("Meeting save failed");
      const meeting: NotebookMeeting = await res.json();

      // Upload transcript lines
      const linesToUpload = parsedLines.length > 0 ? parsedLines
        : aiResult?.transcript_lines?.length ? aiResult.transcript_lines : null;
      if (linesToUpload) {
        await fetch(`${API_URL}/meetings/${meeting.id}/transcript`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: linesToUpload, replace: true }),
        });
      }

      // Upload action items from AI
      if (aiResult?.action_items?.length) {
        for (const item of aiResult.action_items) {
          await fetch(`${API_URL}/meetings/${meeting.id}/action-items`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: item.text, assignee: item.assignee || null }),
          });
        }
      }

      saved(meeting);
    } catch { setError("Couldn't save the meeting. Check the API connection and try again."); }
    finally { setSaving(false); }
  }

  return (
    <NotebookDialog title="Add meeting" close={busy ? undefined : close}>
      {/* Tab row */}
      <div style={{ display: "flex", gap: 0, marginBottom: 16, borderBottom: "1px solid var(--line)" }}>
        {(["form", "paste"] as const).map(t => (
          <button key={t} type="button" disabled={busy} onClick={() => setTab(t)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", border: 0, borderBottom: tab === t ? "2px solid var(--violet)" : "2px solid transparent", background: "transparent", color: tab === t ? "var(--violet)" : "var(--muted)", fontWeight: tab === t ? 600 : 400, fontSize: 13, cursor: "pointer" }}>
            {t === "form" ? <FileText size={14} /> : <Upload size={14} />}
            {t === "form" ? "Details" : "Transcript"}
          </button>
        ))}
      </div>

      <form className={styles.form} onSubmit={submit}>
        <label>Meeting title<input ref={titleRef} name="title" autoFocus required maxLength={160} placeholder="e.g. Product launch check-in" defaultValue={aiResult?.title || ""} style={inp} /></label>
        <div className={styles.formRow}>
          <label>Date and time<input type="datetime-local" name="date" required defaultValue={aiResult?.meeting_date ? new Date(aiResult.meeting_date).toISOString().slice(0, 16) : defaultMeetingTime()} style={inp} /></label>
          <label>Duration (minutes)<input type="number" name="minutes" min={0} max={1440} required defaultValue={aiResult?.duration_minutes || 30} style={inp} /></label>
        </div>
        <label>Participants<input name="participants" placeholder="Full names, separated by commas" defaultValue={aiResult?.participants?.join(", ") || ""} style={inp} /></label>

        {tab === "form" && (
          <label>Summary<textarea ref={summaryRef} name="summary" rows={3} maxLength={8000} placeholder="Add decisions, notes, and follow-ups" defaultValue={aiResult?.summary || ""} style={{ ...inp, resize: "vertical" }} /></label>
        )}

        {tab === "paste" && (
          <div style={{ display: "grid", gap: 8 }}>
            <label>
              Upload transcript file
              <input type="file" accept={transcriptFileTypes} disabled={busy} aria-describedby="transcript-upload-formats"
                onChange={event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void readUpload(file);
                }} />
            </label>
            <p id="transcript-upload-formats" className={styles.recapMeta}>
              Text-based PDF, Word (.docx), TXT, Markdown, CSV, TSV, LOG, SRT, VTT or JSON. Up to 10 MB.
            </p>
            {(uploading || fileName) && <p className={styles.recapMeta} role="status">
              {uploading ? "Extracting text…" : `Text loaded from ${fileName}. Review it below, then select Analyze with AI.`}
            </p>}
            <label style={{ display: "grid", gap: 6, color: "var(--ink)", fontSize: 13, fontWeight: 500 }}>
              Transcript text
              <textarea
                rows={7}
                style={{ ...inp, resize: "vertical", fontFamily: "monospace", fontSize: 12 }}
                placeholder={"Paste your transcript here:\n\n[00:00] Alex: Hello everyone...\nAlex: Hello everyone...\n\nThen click 'Analyze with AI' to auto-fill everything."}
                value={pastedText}
                disabled={busy}
                onChange={e => { setFileName(""); setError(""); handlePaste(e.target.value); }}
              />
            </label>
            {pastedText.length > analysisTextLimit && <p className={styles.recapMeta}>
              AI analyzes the first 12,000 characters. Saving keeps the full transcript.
            </p>}
            <button
              type="button"
              onClick={analyzeWithAI}
              disabled={!pastedText.trim() || busy}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7, height: 36, border: "1px solid var(--violet)", borderRadius: 7, background: "var(--violet)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", opacity: !pastedText.trim() || busy ? 0.5 : 1 }}
            >
              <Sparkles size={14} />
              {analyzing ? "Analyzing transcript…" : "Analyze with AI"}
            </button>
            {aiResult && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <p style={{ display: "flex", alignItems: "center", gap: 5, margin: 0, color: "#318268", fontSize: 12, fontWeight: 600 }}>
                  <Check size={12} /> AI analysis complete
                </p>
                <ul style={{ margin: 0, padding: "0 0 0 16px", color: "var(--muted)", fontSize: 12, lineHeight: "20px" }}>
                  {aiResult.transcript_lines?.length > 0 && <li>{aiResult.transcript_lines.length} transcript lines from {aiResult.participants?.length || 0} speakers</li>}
                  {aiResult.action_items?.length > 0 && <li>{aiResult.action_items.length} action items extracted</li>}
                  {aiResult.topics?.length > 0 && <li>{aiResult.topics.length} topics / chapters identified</li>}
                  <li>Title, summary, and participants pre-filled above ↑</li>
                </ul>
              </div>
            )}
            {parsedLines.length > 0 && !aiResult && (
              <p style={{ display: "flex", alignItems: "center", gap: 5, margin: 0, color: "#318268", fontSize: 12 }}>
                <Check size={12} /> Parsed {parsedLines.length} lines locally (click Analyze with AI for full extraction)
              </p>
            )}
          </div>
        )}

        <label>Notebook visibility<select name="visibility" style={inp}><option value="private">Private</option><option value="workspace">Workspace</option></select></label>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <footer className={styles.formActions}>
          <button type="button" onClick={close} className={styles.secondary} disabled={busy}>Cancel</button>
          <button className={styles.primary} disabled={busy}>{saving ? "Saving…" : "Save meeting"}</button>
        </footer>
      </form>
    </NotebookDialog>
  );
}

/* ── Edit Meeting Dialog ──────────────────────────────────────────────────── */
export function EditMeetingDialog({ meeting, close, saved }: { meeting: NotebookMeeting; close: () => void; saved: (m: NotebookMeeting) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pinput, setPinput] = useState("");
  const [participants, setParticipants] = useState<string[]>(meeting.participants.map(p => p.name));

  function addP() {
    const n = pinput.trim();
    if (n && !participants.includes(n)) { setParticipants(prev => [...prev, n]); setPinput(""); }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) { setError("Title is required."); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch(`${API_URL}/meetings/${meeting.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, meeting_date: data.get("date"), duration_seconds: Number(data.get("minutes")) * 60, summary: String(data.get("summary") ?? ""), participant_names: participants }),
      });
      if (!res.ok) throw new Error();
      saved(await res.json());
      close();
    } catch { setError("Couldn't save changes. Try again."); }
    finally { setSaving(false); }
  }

  const isoDate = new Date(meeting.meeting_date).toISOString().slice(0, 16);

  return (
    <NotebookDialog title="Edit meeting" close={saving ? undefined : close}>
      <form className={styles.form} onSubmit={submit}>
        <label>Meeting title<input name="title" autoFocus required maxLength={160} defaultValue={meeting.title} style={inp} /></label>
        <div className={styles.formRow}>
          <label>Date and time<input type="datetime-local" name="date" required defaultValue={isoDate} style={inp} /></label>
          <label>Duration (minutes)<input type="number" name="minutes" min={0} max={1440} required defaultValue={Math.round(meeting.duration_seconds / 60)} style={inp} /></label>
        </div>

        {/* Participants */}
        <div style={{ display: "grid", gap: 8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--ink)", fontSize: 13, fontWeight: 500 }}><Users size={13} />Participants</span>
          <div style={{ display: "flex", gap: 7 }}>
            <input style={{ ...inp, flex: 1 }} placeholder="Add participant name…" value={pinput} onChange={e => setPinput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addP(); } }} />
            <button type="button" className={styles.secondary} style={{ display: "flex", alignItems: "center", gap: 5, padding: "0 11px", minHeight: 34, fontSize: 13 }} onClick={addP}><Plus size={13} />Add</button>
          </div>
          {participants.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {participants.map(name => (
                <span key={name} style={tagStyle}>
                  {name}
                  <button type="button" style={tagBtn} onClick={() => setParticipants(prev => prev.filter(p => p !== name))} aria-label={`Remove ${name}`}><X size={10} /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        <label>Summary<textarea name="summary" rows={3} maxLength={8000} defaultValue={meeting.summary} style={{ ...inp, resize: "vertical" }} /></label>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <footer className={styles.formActions}>
          <button type="button" onClick={close} className={styles.secondary} disabled={saving}>Cancel</button>
          <button className={styles.primary} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
        </footer>
      </form>
    </NotebookDialog>
  );
}

/* ── Delete Meeting Dialog ────────────────────────────────────────────────── */
export function DeleteMeetingDialog({ meeting, close, deleted }: { meeting: NotebookMeeting; close: () => void; deleted: (id: number) => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`${API_URL}/meetings/${meeting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      deleted(meeting.id);
      close();
    } catch { setError("Failed to delete. Try again."); setDeleting(false); }
  }

  return (
    <NotebookDialog title="Delete meeting" close={deleting ? undefined : close}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "12px 0 20px", textAlign: "center" }}>
        <div style={{ display: "grid", placeItems: "center", width: 52, height: 52, borderRadius: "50%", background: "#fce8ee", color: "#c0334f" }}><Trash2 size={24} /></div>
        <p style={{ margin: 0, color: "var(--ink)", fontSize: 14, lineHeight: "22px" }}>
          Are you sure you want to delete <strong>&ldquo;{meeting.title}&rdquo;</strong>?<br />
          <span style={{ color: "var(--muted)", fontSize: 13 }}>This permanently removes the meeting, its transcript, action items, and all associated data.</span>
        </p>
      </div>
      {error && <p role="alert" className={styles.formError}>{error}</p>}
      <footer className={styles.formActions}>
        <button className={styles.secondary} onClick={close} disabled={deleting}>Cancel</button>
        <button onClick={handleDelete} disabled={deleting} style={{ display: "inline-flex", alignItems: "center", gap: 7, minHeight: 35, padding: "6px 14px", border: "1px solid #c0334f", borderRadius: 7, background: "#c0334f", color: "#fff", fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
          {deleting ? "Deleting…" : "Delete meeting"}
        </button>
      </footer>
    </NotebookDialog>
  );
}

/* ── Recap Dialog ─────────────────────────────────────────────────────────── */
export function RecapDialog({ meeting, close }: { meeting: NotebookMeeting; close: () => void }) {
  return (
    <NotebookDialog title={meeting.title} close={close}>
      <p className={styles.recapMeta}>{meetingDetails(meeting)}</p>
      <p className={styles.recapMeta}>{SOURCES[meeting.source]} · {VISIBILITIES[meeting.visibility]}</p>
      {meeting.participants.length > 0 && (
        <p className={styles.recapMeta}>Participants · {meeting.participants.map(p => p.name).join(", ")}</p>
      )}
      <section className={styles.recap}>
        <h3><FileText size={17} />Meeting summary</h3>
        <p>{meeting.summary || "This meeting doesn't have a summary yet."}</p>
      </section>
      <footer className={styles.formActions}>
        <button className={styles.secondary} onClick={close}>Close</button>
        <a href={`/meetings/${meeting.id}`} className={styles.primary} style={{ textDecoration: "none" }}>
          Open full transcript →
        </a>
      </footer>
    </NotebookDialog>
  );
}

/* ── Channel Dialog ───────────────────────────────────────────────────────── */
export function ChannelDialog({ close, create }: { close: () => void; create: (name: string) => string | undefined }) {
  const [error, setError] = useState("");
  return (
    <NotebookDialog title="Create channel" close={close}>
      <form className={styles.form} onSubmit={e => { e.preventDefault(); const n = String(new FormData(e.currentTarget).get("name")).trim(); setError(create(n) ?? ""); }}>
        <label>Channel name<input name="name" autoFocus required maxLength={64} placeholder="e.g. Product launches" style={inp} /></label>
        <p className={styles.recapMeta}>Personal channels are saved in this browser.</p>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <footer className={styles.formActions}><button className={styles.primary}>Create channel</button></footer>
      </form>
    </NotebookDialog>
  );
}

/* ── Assign Dialog ────────────────────────────────────────────────────────── */
export function AssignDialog({ channels, close, assign }: { channels: Channel[]; close: () => void; assign: (name: string) => boolean }) {
  const [error, setError] = useState(false);
  return (
    <NotebookDialog title="Add to channel" close={close}>
      <form className={styles.form} onSubmit={e => { e.preventDefault(); setError(!assign(String(new FormData(e.currentTarget).get("channel")))); }}>
        <label>Channel<select name="channel" style={inp}>{channels.map(c => <option key={c.name}>{c.name}</option>)}</select></label>
        {error && <p role="alert" className={styles.formError}>Couldn't save the channel in this browser.</p>}
        <footer className={styles.formActions}><button className={styles.primary}>Add selected meetings</button></footer>
      </form>
    </NotebookDialog>
  );
}
