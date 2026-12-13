"use client";

import {
  ArrowLeft, BookOpen, Check, ChevronRight, Copy, Download,
  FileText, Hash, LayoutList, ListChecks, MoreHorizontal,
  Pause, Play, Plus, Search, Sparkles, Trash2,
  Users, Volume2, X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { WorkspaceRail, Channels } from "../notebook-controls";
import { API_URL } from "../../home/home-data";
import styles from "./detail.module.css";
import shell from "../notebook.module.css";

/* ── Types ────────────────────────────────────────────────────────────────── */
type Participant = { id: number; name: string; email?: string | null };
type TranscriptLine = { id: number; speaker_name: string; text: string; start_seconds: number; end_seconds: number };
type ActionItem = { id: number; text: string; assignee: string | null; completed: boolean };
type Topic = { id: number; title: string; start_seconds: number };
type MeetingDetail = {
  id: number; title: string; meeting_date: string; duration_seconds: number;
  summary: string; overview: string; audio_url: string | null;
  participants: Participant[];
  transcript_lines: TranscriptLine[];
  action_items: ActionItem[];
  topics: Topic[];
};
type Channel = { name: string; meetingIds: number[] };

/* ── Helpers ──────────────────────────────────────────────────────────────── */
function fmt(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
function dur(s: number) {
  const m = Math.round(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
function ini(name: string) {
  return name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
}
const AV_COLORS = [
  { background: "#eeebff", color: "#5b48c9" },
  { background: "#e7f5ef", color: "#318268" },
  { background: "#fff0e6", color: "#ad6b3c" },
  { background: "#fce8f8", color: "#a03490" },
  { background: "#e8f0fe", color: "#2d6cb5" },
];
function avColor(i: number) { return AV_COLORS[Math.abs(i) % AV_COLORS.length]; }
const fullFmt = new Intl.DateTimeFormat("en", {
  weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
});

function highlightMatch(text: string, q: string): React.ReactNode {
  if (!q) return text;
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${esc})`, "gi"));
  return parts.map((p, i) =>
    p.toLowerCase() === q.toLowerCase()
      ? <mark key={i} className={styles.txHighlight}>{p}</mark>
      : p
  );
}

/* ── Speaker voice profiles — varied pitch/rate per speaker index ────────── */
const VOICE_PROFILES = [
  { pitch: 1.0, rate: 0.95 },
  { pitch: 1.25, rate: 1.05 },
  { pitch: 0.85, rate: 0.9  },
  { pitch: 1.4,  rate: 1.0  },
  { pitch: 0.75, rate: 1.1  },
];
function voiceProfile(speakerIndex: number) {
  return VOICE_PROFILES[Math.abs(speakerIndex) % VOICE_PROFILES.length];
}

type TabKey = "summary" | "action_items" | "topics" | "notes";

/* ── Page ─────────────────────────────────────────────────────────────────── */
export default function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [tab, setTab] = useState<TabKey>("summary");

  /* transcript search */
  const [txQ, setTxQ] = useState("");
  const [activeLine, setActiveLine] = useState<number | null>(null);

  /* TTS player state */
  const [playing, setPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [vol, setVol] = useState(90);
  const ttsRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lineIdxRef = useRef(0);
  const playingRef = useRef(false);
  const meetingRef = useRef<MeetingDetail | null>(null);
  const generationRef = useRef(0); // bump on every seek so stale onend handlers don't chain

  /* action items */
  const [newAction, setNewAction] = useState("");
  const [savingAction, setSavingAction] = useState(false);

  /* menus / modals */
  const [showMenu, setShowMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  /* channels (sidebar) */
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [view, setView] = useState<string>("all");

  /* keep refs in sync */
  useEffect(() => { meetingRef.current = meeting; }, [meeting]);
  useEffect(() => { playingRef.current = playing; }, [playing]);

  /* ── load ─────────────────────────────────────────────────────────────── */
  useEffect(() => {
    setStatus("loading");
    fetch(`${API_URL}/meetings/${id}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setMeeting(d); setStatus("ready"); })
      .catch(() => setStatus("error"));
  }, [id]);

  /* ── stop TTS on unmount ─────────────────────────────────────────────── */
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  /* ── close menu on outside click ─────────────────────────────────────── */
  useEffect(() => {
    function h(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  /* ── notice auto-clear ────────────────────────────────────────────────── */
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  /* ── load channels ────────────────────────────────────────────────────── */
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("meetly-personal-channels") || "[]");
      if (Array.isArray(stored)) setChannels(stored);
    } catch {}
  }, []);

  /* ── scroll active line into view ────────────────────────────────────── */
  const lineRefCb = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeLine]);

  /* ── TTS core: speak one line, then chain to the next ───────────────── */
  function speakLine(idx: number, generation: number) {
    const m = meetingRef.current;
    if (!m || idx >= m.transcript_lines.length) {
      setPlaying(false);
      playingRef.current = false;
      setCurrentLineIdx(0);
      lineIdxRef.current = 0;
      return;
    }

    window.speechSynthesis.cancel();

    const line = m.transcript_lines[idx];
    const speakerIdx = m.participants.findIndex(p => p.name === line.speaker_name);
    const profile = voiceProfile(speakerIdx >= 0 ? speakerIdx : idx);

    // Show speaker name, then read just the text (no "said:" prefix)
    const utt = new SpeechSynthesisUtterance(line.text);
    utt.pitch = profile.pitch;
    utt.rate = profile.rate;
    utt.volume = vol / 100;

    utt.onstart = () => {
      // If a newer seek happened, abort this utterance
      if (generationRef.current !== generation) { window.speechSynthesis.cancel(); return; }
      lineIdxRef.current = idx;
      setCurrentLineIdx(idx);
      setActiveLine(line.id);
    };

    utt.onend = () => {
      // Only chain if still the same generation and still playing
      if (generationRef.current !== generation || !playingRef.current) return;
      speakLine(idx + 1, generation);
    };

    utt.onerror = (e) => {
      if (e.error === "interrupted") return; // cancelled intentionally
      if (generationRef.current !== generation || !playingRef.current) return;
      speakLine(idx + 1, generation); // skip errored line
    };

    ttsRef.current = utt;
    window.speechSynthesis.speak(utt);
  }

  /* ── play / pause ─────────────────────────────────────────────────────── */
  function togglePlay() {
    if (!meeting?.transcript_lines.length) return;

    if (playing) {
      window.speechSynthesis.pause();
      setPlaying(false);
      playingRef.current = false;
    } else {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else {
        const gen = ++generationRef.current;
        speakLine(currentLineIdx, gen);
      }
      setPlaying(true);
      playingRef.current = true;
    }
  }

  /* ── seek to a specific line index ───────────────────────────────────── */
  function seekToLine(idx: number) {
    // Bump generation so any in-flight utterance's onend is ignored
    const gen = ++generationRef.current;
    window.speechSynthesis.cancel();
    lineIdxRef.current = idx;
    setCurrentLineIdx(idx);
    setActiveLine(meeting?.transcript_lines[idx]?.id ?? null);
    setPlaying(true);
    playingRef.current = true;
    // Small delay so cancel() finishes before we queue the new utterance
    setTimeout(() => speakLine(idx, gen), 80);
  }

  /* ── seek by clicking waveform (maps position → line) ────────────────── */
  function seekToSeconds(seconds: number) {
    if (!meeting?.transcript_lines.length) return;
    const idx = meeting.transcript_lines.reduce((best, line, i) =>
      Math.abs(line.start_seconds - seconds) < Math.abs(meeting.transcript_lines[best].start_seconds - seconds) ? i : best
    , 0);
    seekToLine(idx);
  }

  function handleWaveformClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!meeting) return;
    const r = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - r.left) / r.width;
    seekToSeconds(Math.round(pct * meeting.duration_seconds));
  }

  /* progress = fraction of lines spoken */
  const totalLines = meeting?.transcript_lines.length ?? 1;
  const progress = totalLines > 1 ? (currentLineIdx / (totalLines - 1)) * 100 : 0;

  /* displayed time = start_seconds of current line */
  const displayTime = meeting?.transcript_lines[currentLineIdx]?.start_seconds ?? 0;

  const filteredLines = meeting?.transcript_lines.filter(l =>
    txQ ? l.text.toLowerCase().includes(txQ.toLowerCase()) : true
  ) ?? [];

  /* ── action items ─────────────────────────────────────────────────────── */
  async function toggleAction(item: ActionItem) {
    try {
      const r = await fetch(`${API_URL}/meetings/${id}/action-items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !item.completed }),
      });
      if (!r.ok) throw new Error();
      const updated: ActionItem = await r.json();
      setMeeting(m => m ? { ...m, action_items: m.action_items.map(a => a.id === updated.id ? updated : a) } : m);
    } catch { setNotice("Failed to update action item."); }
  }

  async function addAction() {
    if (!newAction.trim()) return;
    setSavingAction(true);
    try {
      const r = await fetch(`${API_URL}/meetings/${id}/action-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: newAction.trim() }),
      });
      if (!r.ok) throw new Error();
      const created: ActionItem = await r.json();
      setMeeting(m => m ? { ...m, action_items: [...m.action_items, created] } : m);
      setNewAction("");
      setNotice("Action item added.");
    } catch { setNotice("Failed to add action item."); }
    finally { setSavingAction(false); }
  }

  async function delAction(itemId: number) {
    try {
      const r = await fetch(`${API_URL}/meetings/${id}/action-items/${itemId}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      setMeeting(m => m ? { ...m, action_items: m.action_items.filter(a => a.id !== itemId) } : m);
      setNotice("Action item removed.");
    } catch { setNotice("Failed to delete action item."); }
  }

  function copyTranscript() {
    const text = meeting?.transcript_lines.map(l =>
      `[${fmt(l.start_seconds)}] ${l.speaker_name}: ${l.text}`
    ).join("\n") ?? "";
    navigator.clipboard.writeText(text);
    setNotice("Transcript copied to clipboard.");
  }

  function exportMd() {
    if (!meeting) return;
    const md = [
      `# ${meeting.title}`,
      `\n## Summary\n${meeting.summary || "(none)"}`,
      `\n## Action Items\n${meeting.action_items.map(a => `- [${a.completed ? "x" : " "}] ${a.text}${a.assignee ? ` (@${a.assignee})` : ""}`).join("\n") || "(none)"}`,
      `\n## Topics\n${meeting.topics.map(t => `- ${t.title} (${fmt(t.start_seconds)})`).join("\n") || "(none)"}`,
      `\n## Transcript\n${meeting.transcript_lines.map(l => `[${fmt(l.start_seconds)}] **${l.speaker_name}**: ${l.text}`).join("\n") || "(none)"}`,
    ].join("\n");
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${meeting.title}.md`; a.click();
    URL.revokeObjectURL(url);
    setNotice("Exported as Markdown.");
  }

  /* ── loading / error states ───────────────────────────────────────────── */
  if (status === "loading") return (
    <div className={shell.workspace}>
      <WorkspaceRail assistant={() => {}} chooseVoice={() => {}} info={() => {}} />
      {channelsOpen && <button className={shell.drawerBackdrop} onClick={() => setChannelsOpen(false)} aria-label="Dismiss" />}
      <Channels channels={channels} choose={v => setView(v)} view={view as any} addChannel={() => {}} expanded={channelsOpen} close={() => setChannelsOpen(false)} />
      <div className={shell.main}>
        <div className={styles.shell}>
          <div className={styles.centered}><div className={styles.spinner} /><span>Loading meeting…</span></div>
        </div>
      </div>
    </div>
  );

  if (status === "error" || !meeting) return (
    <div className={shell.workspace}>
      <WorkspaceRail assistant={() => {}} chooseVoice={() => {}} info={() => {}} />
      {channelsOpen && <button className={shell.drawerBackdrop} onClick={() => setChannelsOpen(false)} aria-label="Dismiss" />}
      <Channels channels={channels} choose={v => setView(v)} view={view as any} addChannel={() => {}} expanded={channelsOpen} close={() => setChannelsOpen(false)} />
      <div className={shell.main}>
        <div className={styles.shell}>
          <div className={styles.centered}>
            <strong>Meeting not found</strong>
            <span>It may have been deleted or the link is invalid.</span>
            <Link href="/meetings" className={`${styles.btn} ${styles.btnOutline}`} style={{ marginTop: 8 }}>
              <ArrowLeft size={14} />Back to meetings
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  const done = meeting.action_items.filter(a => a.completed).length;
  const total = meeting.action_items.length;

  return (
    <div className={shell.workspace}>
      {/* ── workspace rail ───────────────────────────────────────────── */}
      <WorkspaceRail assistant={() => {}} chooseVoice={() => {}} info={() => {}} />

      {/* ── channels sidebar ─────────────────────────────────────────── */}
      {channelsOpen && <button className={shell.drawerBackdrop} onClick={() => setChannelsOpen(false)} aria-label="Dismiss channels" />}
      <Channels channels={channels} choose={v => setView(v)} view={view as any} addChannel={() => {}} expanded={channelsOpen} close={() => setChannelsOpen(false)} />

      {/* ── main area ────────────────────────────────────────────────── */}
      <div className={shell.main}>
        <div className={styles.shell}>

          {/* ── topbar ───────────────────────────────────────────────── */}
          <div className={styles.topbar}>
            <div className={styles.breadcrumb}>
              <Link href="/meetings"><ArrowLeft size={14} />Meetings</Link>
              <ChevronRight size={12} className={styles.breadcrumbSep} />
              <span className={styles.breadcrumbTitle}>{meeting.title}</span>
            </div>
            <div className={styles.topbarActions} ref={menuRef}>
              <button className={`${styles.btn} ${styles.btnOutline}`} onClick={exportMd}>
                <Download size={13} />Export
              </button>
              <div className={styles.menuWrap}>
                <button className={styles.iconBtn} onClick={() => setShowMenu(v => !v)} aria-label="More options">
                  <MoreHorizontal size={17} />
                </button>
                {showMenu && (
                  <div className={styles.contextMenu}>
                    <button onClick={() => { copyTranscript(); setShowMenu(false); }}>
                      <Copy size={13} />Copy transcript
                    </button>
                    <button className={styles.danger} onClick={() => {
                      setShowMenu(false);
                      if (confirm(`Delete "${meeting.title}"?`)) {
                        fetch(`${API_URL}/meetings/${id}`, { method: "DELETE" })
                          .then(() => router.push("/meetings"))
                          .catch(() => setNotice("Delete failed."));
                      }
                    }}>
                      <Trash2 size={13} />Delete meeting
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── two-column body ──────────────────────────────────────── */}
          <div className={styles.body}>

            {/* ══ LEFT: player + transcript ══════════════════════════ */}
            <div className={styles.left}>

              {/* meeting header */}
              <div className={styles.meetingHeader}>
                <h1 className={styles.meetingTitle}>{meeting.title}</h1>
                <div className={styles.meetingMeta}>
                  <span>{fullFmt.format(new Date(meeting.meeting_date))}</span>
                  <span className={styles.metaSep}>·</span>
                  <span>{dur(meeting.duration_seconds)}</span>
                  <span className={styles.metaSep}>·</span>
                  <span>{meeting.participants.length} participant{meeting.participants.length !== 1 ? "s" : ""}</span>
                </div>
                <div className={styles.participants}>
                  {meeting.participants.map((p, i) => (
                    <div key={p.id} className={styles.participant}>
                      <span className={styles.participantAv} style={avColor(i)}>{ini(p.name)}</span>
                      <span>{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── player ─────────────────────────────────────────── */}
              <div className={styles.player}>
                {/* TTS label */}
                {meeting.transcript_lines.length > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, color: "var(--muted)", fontSize: 11 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 20, background: "var(--tint)", color: "var(--violet)", fontWeight: 600 }}>
                      <Volume2 size={10} />Text-to-speech playback
                    </span>
                    <span>Line {currentLineIdx + 1} of {meeting.transcript_lines.length}</span>
                  </div>
                )}
                {/* waveform */}
                <div className={styles.waveform} onClick={handleWaveformClick}>
                  {Array.from({ length: 90 }, (_, i) => {
                    const h = 15 + Math.abs(Math.sin(i * 0.37 + 1.1) * 55 + Math.sin(i * 0.8) * 25);
                    const filled = (i / 90) * 100 <= progress;
                    return (
                      <div key={i} className={styles.bar}
                        style={{ height: `${Math.min(h, 92)}%`, opacity: filled ? 1 : 0.22 }} />
                    );
                  })}
                  <div className={styles.seekThumb} style={{ left: `${progress}%` }} />
                </div>

                {/* controls */}
                <div className={styles.playerControls}>
                  <button className={styles.playBtn} onClick={togglePlay}
                    aria-label={playing ? "Pause" : "Play"}
                    disabled={!meeting.transcript_lines.length}>
                    {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                  </button>
                  <span className={styles.playerTime}>
                    {fmt(displayTime)} / {fmt(meeting.duration_seconds)}
                  </span>
                  <div className={styles.volumeRow}>
                    <Volume2 size={13} />
                    <input type="range" min={0} max={100} value={vol}
                      onChange={e => setVol(Number(e.target.value))}
                      aria-label="Volume" />
                  </div>
                  <div className={styles.playerRight}>
                    <button className={`${styles.chip} ${styles.chipPurple}`}
                      onClick={() => setNotice("Soundbites coming soon!")}>
                      <Sparkles size={11} />Soundbites
                    </button>
                    <button className={styles.chip}
                      onClick={() => setNotice("Speaker identification coming soon!")}>
                      <Users size={11} />Speakers
                    </button>
                  </div>
                </div>
              </div>

              {/* ── transcript ─────────────────────────────────────── */}
              <div className={styles.transcriptSection}>
                <div className={styles.transcriptToolbar}>
                  <h2><LayoutList size={15} />Transcript</h2>
                  <div className={styles.txActions}>
                    <div className={styles.txSearch}>
                      <Search size={13} />
                      <input
                        placeholder="Search transcript…"
                        value={txQ}
                        onChange={e => setTxQ(e.target.value)}
                        aria-label="Search transcript"
                      />
                      {txQ && (
                        <button className={styles.txClear} onClick={() => setTxQ("")} aria-label="Clear">
                          <X size={11} />
                        </button>
                      )}
                    </div>
                    <button className={`${styles.btn} ${styles.btnOutline}`} onClick={copyTranscript}>
                      <Copy size={12} />Copy
                    </button>
                  </div>
                </div>

                {txQ && (
                  <div className={styles.txMatchCount}>
                    {filteredLines.length} match{filteredLines.length !== 1 ? "es" : ""} for &ldquo;{txQ}&rdquo;
                  </div>
                )}

                <div className={styles.txList}>
                  {meeting.transcript_lines.length === 0 ? (
                    <div className={styles.txEmpty}>
                      No transcript available for this meeting.
                    </div>
                  ) : filteredLines.length === 0 ? (
                    <div className={styles.txEmpty}>No lines match your search.</div>
                  ) : (
                    filteredLines.map(line => {
                      const isActive = line.id === activeLine;
                      const pIdx = meeting.participants.findIndex(p => p.name === line.speaker_name);
                      // find this line's true index in the full transcript for accurate seeking
                      const lineIdx = meeting.transcript_lines.findIndex(l => l.id === line.id);
                      return (
                        <div
                          key={line.id}
                          ref={isActive ? lineRefCb : null}
                          className={`${styles.txLine}${isActive ? ` ${styles.txLineActive}` : ""}`}
                          onClick={() => seekToLine(lineIdx)}
                        >
                          <button className={styles.txTimestamp} title="Click to play from here"
                            onClick={e => { e.stopPropagation(); seekToLine(lineIdx); }}>
                            {fmt(line.start_seconds)}
                          </button>
                          <div className={styles.txAv} style={avColor(pIdx >= 0 ? pIdx : 0)}>
                            {ini(line.speaker_name)}
                          </div>
                          <div className={styles.txContent}>
                            <span className={styles.txSpeaker}>{line.speaker_name}</span>
                            <p className={styles.txText}>
                              {txQ ? highlightMatch(line.text, txQ) : line.text}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* ══ RIGHT: summary / actions / topics ══════════════════ */}
            <div className={styles.right}>
              {/* tabs */}
              <div className={styles.panelTabs}>
                {([
                  { key: "summary", icon: <BookOpen size={13} />, label: "Summary" },
                  { key: "action_items", icon: <ListChecks size={13} />, label: "Actions", badge: total > 0 ? `${done}/${total}` : undefined },
                  { key: "topics", icon: <Hash size={13} />, label: "Topics" },
                  { key: "notes", icon: <FileText size={13} />, label: "Notes" },
                ] as const).map(t => (
                  <button key={t.key}
                    className={`${styles.panelTab}${tab === t.key ? ` ${styles.panelTabActive}` : ""}`}
                    onClick={() => setTab(t.key)}>
                    {t.icon}{t.label}
                    {"badge" in t && t.badge && <span className={styles.tabBadge}>{t.badge}</span>}
                  </button>
                ))}
              </div>

              <div className={styles.panelBody}>

                {/* ── Summary ───────────────────────────────────────── */}
                {tab === "summary" && (
                  <>
                    <div className={styles.aiBadge}><Sparkles size={11} />AI-generated summary</div>
                    {meeting.overview && <p className={styles.overviewText}>{meeting.overview}</p>}
                    <p className={styles.summaryText}>{meeting.summary || "No summary available for this meeting."}</p>
                    {meeting.topics.length > 0 && (
                      <>
                        <h3 className={styles.panelSubheading}>Key topics</h3>
                        <div className={styles.topicChips}>
                          {meeting.topics.map(t => (
                            <button key={t.id} className={styles.topicChip}
                              onClick={() => { seekToSeconds(t.start_seconds); setTab("topics"); }}>
                              <Hash size={10} />{t.title}
                              <span className={styles.chipTime}>{fmt(t.start_seconds)}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* ── Action Items ───────────────────────────────────── */}
                {tab === "action_items" && (
                  <>
                    <div className={styles.actionHeader}>
                      <h3>Action items</h3>
                      <span className={styles.actionProgress}>{done}/{total} done</span>
                    </div>
                    {total > 0 && (
                      <div className={styles.progressBar}>
                        <div className={styles.progressFill}
                          style={{ width: `${(done / total) * 100}%` }} />
                      </div>
                    )}
                    <div className={styles.actionList}>
                      {meeting.action_items.length === 0 && (
                        <p className={styles.panelEmpty}>No action items yet.</p>
                      )}
                      {meeting.action_items.map(item => (
                        <div key={item.id}
                          className={`${styles.actionItem}${item.completed ? ` ${styles.done}` : ""}`}>
                          <button
                            className={`${styles.actionCheck}${item.completed ? ` ${styles.actionCheckDone}` : ""}`}
                            onClick={() => toggleAction(item)}
                            aria-label={item.completed ? "Mark incomplete" : "Mark complete"}>
                            {item.completed && <Check size={10} />}
                          </button>
                          <div className={styles.actionBody}>
                            <span className={styles.actionText}
                              style={item.completed ? { textDecoration: "line-through" } : undefined}>
                              {item.text}
                            </span>
                            {item.assignee && (
                              <span className={styles.actionAssignee}>
                                <Users size={10} />{item.assignee}
                              </span>
                            )}
                          </div>
                          <button className={styles.actionDel}
                            onClick={() => delAction(item.id)}
                            aria-label="Delete action item">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className={styles.actionAddRow}>
                      <input className={styles.actionInput}
                        placeholder="Add action item…"
                        value={newAction}
                        onChange={e => setNewAction(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && addAction()} />
                      <button className={`${styles.btn} ${styles.btnPrimary}`}
                        onClick={addAction}
                        disabled={savingAction || !newAction.trim()}>
                        <Plus size={13} />Add
                      </button>
                    </div>
                  </>
                )}

                {/* ── Topics / Chapters ──────────────────────────────── */}
                {tab === "topics" && (
                  <>
                    <div className={styles.aiBadge}><Sparkles size={11} />AI-generated chapters</div>
                    {meeting.topics.length === 0 ? (
                      <div className={styles.panelEmpty}>No topics identified for this meeting.</div>
                    ) : (
                      <div className={styles.chapters}>
                        {meeting.topics.map((t, i) => {
                          const isActive = displayTime >= t.start_seconds &&
                            (i === meeting.topics.length - 1 || displayTime < meeting.topics[i + 1].start_seconds);
                          return (
                            <button key={t.id}
                              className={`${styles.chapter}${isActive ? ` ${styles.chapterActive}` : ""}`}
                              onClick={() => { seekToSeconds(t.start_seconds); setTab("summary"); }}>
                              <span className={styles.chapterNum}>{String(i + 1).padStart(2, "0")}</span>
                              <div className={styles.chapterInfo}>
                                <span className={styles.chapterTitle}>{t.title}</span>
                                <span className={styles.chapterTime}>{fmt(t.start_seconds)}</span>
                              </div>
                              <ChevronRight size={13} className={styles.chapterArrow} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {/* ── Notes ──────────────────────────────────────────── */}
                {tab === "notes" && (
                  <>
                    <div className={styles.aiBadge}><Sparkles size={11} />Meeting notes</div>
                    {meeting.overview && <p className={styles.overviewText}>{meeting.overview}</p>}
                    <p className={styles.summaryText}>{meeting.summary || "No notes available."}</p>
                    <button className={`${styles.btn} ${styles.btnOutline}`}
                      style={{ marginTop: 16 }} onClick={exportMd}>
                      <Download size={12} />Export as Markdown
                    </button>
                  </>
                )}

              </div>
            </div>
          </div>
        </div>

        {/* toast */}
        {notice && <p className={shell.toast} role="status">{notice}</p>}
      </div>
    </div>
  );
}
