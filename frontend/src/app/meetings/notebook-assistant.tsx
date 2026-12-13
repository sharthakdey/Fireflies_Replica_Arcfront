"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, CalendarPlus, Hash, Layers, Plus, Sparkles, X } from "lucide-react";
import { API_URL } from "../home/home-data";
import { brands } from "../home/chat-brands";
import { WORKSPACE_HOST } from "./notebook-data";
import type { NotebookMeeting } from "./notebook-data";
import styles from "./notebook.module.css";

type Message = { role: "user" | "assistant"; text: string };

type Props = {
  scope: string;
  meetings: NotebookMeeting[];
  mobileOpen: boolean;
  desktopOpen: boolean;
  close: () => void;
  pick: (meeting: NotebookMeeting) => void;
  addMeeting: () => void;
  connect: () => void;
};

const SUGGESTIONS = [
  "Summarize the latest meeting",
  "What are my open action items?",
  "What decisions were made this week?",
  "Who spoke most in recent meetings?",
];

export default function NotebookAssistant({
  scope, meetings, mobileOpen, desktopOpen, close, pick, addMeeting, connect,
}: Props) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function ask(question: string) {
    if (!question.trim() || loading) return;
    setInput("");
    setError("");
    setMessages(prev => [...prev, { role: "user", text: question }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          meeting_ids: meetings.map(m => m.id),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "AI request failed");
      }
      const data = await res.json();
      setMessages(prev => [...prev, { role: "assistant", text: data.answer }]);
    } catch (e: any) {
      const msg = e.message?.includes("GROQ_API_KEY")
        ? "GROQ_API_KEY not configured. Add it to backend/.env"
        : e.message || "Something went wrong.";
      setError(msg);
      setMessages(prev => [...prev, { role: "assistant", text: `⚠️ ${msg}` }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input.trim());
  }

  function reset() { setMessages([]); setInput(""); setError(""); }

  const hasMessages = messages.length > 0;

  return (
    <aside
      className={styles.assistant}
      data-desktop={desktopOpen}
      data-mobile={mobileOpen}
      aria-label="Ask Fred panel"
    >
      {/* Header */}
      <header className={styles.assistantHeader}>
        <div style={{ display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: 6, background: "var(--tint)", color: "var(--violet)", flexShrink: 0 }}>
          <Sparkles size={13} />
        </div>
        <h2>AskFred</h2>
        <button className={styles.icon} onClick={reset} aria-label="New conversation" title="New conversation">
          <Plus size={19} />
        </button>
        <button className={styles.icon} onClick={close} aria-label="Close AskFred" title="Close AskFred">
          <X size={18} />
        </button>
      </header>

      {/* Conversation */}
      <div className={styles.conversation} aria-live="polite">
        {!hasMessages ? (
          <>
            {/* Connect card */}
            <section className={styles.connectCard}>
              <div className={styles.connectorIcons} aria-hidden="true">
                <img src={brands.Slack} width={34} height={34} alt="" />
                <img src={brands.Gmail} width={34} height={34} alt="" />
              </div>
              <p><strong>Connect Slack and Gmail</strong> — get answers with more context.</p>
              <button onClick={connect}>Connect</button>
            </section>

            {/* Scheduler card */}
            <section className={styles.schedulerCard}>
              <span><CalendarPlus size={19} /></span>
              <div>
                <strong>Meetly Scheduler</strong>
                <p>Prepare for upcoming meetings. <Link href="/home/meeting-prep?schedule=1">Try now</Link></p>
              </div>
            </section>

            {/* Welcome */}
            <div className={styles.askEmpty}>
              <Sparkles size={28} aria-hidden="true" />
              <h3>Hi {WORKSPACE_HOST}!<br /><span>Ask me anything about your meetings</span></h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 20, width: "100%" }}>
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    className={styles.secondary}
                    style={{ textAlign: "left", justifyContent: "flex-start" }}
                    onClick={() => ask(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{
                display: "flex",
                flexDirection: "column",
                alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                gap: 4,
              }}>
                {msg.role === "assistant" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--violet)", fontSize: 11, fontWeight: 600 }}>
                    <Sparkles size={11} />Fred
                  </div>
                )}
                <div className={msg.role === "user" ? styles.question : styles.answer} style={
                  msg.role === "assistant" ? {
                    display: "block",
                    width: "100%",
                    padding: "10px 12px",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    lineHeight: "22px",
                    fontSize: 13,
                    cursor: "default",
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    background: "var(--card)",
                  } : {
                    maxWidth: "88%",
                  }
                }>
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", color: "var(--muted)", fontSize: 13 }}>
                <div style={{ display: "flex", gap: 4 }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: "var(--violet)",
                      animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
                Fred is thinking…
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <footer className={styles.askFooter}>
        <form className={styles.composer} onSubmit={handleSubmit}>
          <span className={styles.scope}><Hash size={15} /> {scope}</span>
          <textarea
            aria-label="Ask Fred about meetings"
            placeholder="Ask anything about these meetings…"
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                ask(input.trim());
              }
            }}
          />
          <div className={styles.composerActions}>
            <button type="button" className={styles.icon} onClick={addMeeting} aria-label="Add meeting" title="Add meeting">
              <Plus size={19} />
            </button>
            <button type="button" className={styles.icon} onClick={connect} aria-label="Connectors" title="Connectors">
              <Layers size={18} />
            </button>
            <button className={styles.primary} disabled={!input.trim() || loading} aria-label="Send question">
              <ArrowUp size={19} />
            </button>
          </div>
        </form>
        {/* bounce animation */}
        <style>{`@keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }`}</style>
      </footer>
    </aside>
  );
}
