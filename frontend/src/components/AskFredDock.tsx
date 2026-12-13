"use client";

import { Sparkles, X } from "lucide-react";
import { useState } from "react";

export default function AskFredDock({ meetingId }: { meetingId?: number }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const suggestions = meetingId
    ? ["Summarize this meeting", "What were the key decisions?", "List all action items"]
    : ["What are my open action items?", "Summarize this week", "Who spoke most this month?"];

  async function ask(question: string) {
    if (!question?.trim()) return;
    setQ(question);
    setOpen(true);
    setLoading(true);
    setAnswer("");
    // Simulate AI response (placeholder)
    await new Promise((r) => setTimeout(r, 900));
    setAnswer(
      meetingId
        ? "This is a placeholder response. Connect an LLM to generate real answers about your meeting."
        : "This is a placeholder response. AskFred would search across all your meetings and provide AI-powered answers here."
    );
    setLoading(false);
  }

  return (
    <>
      {open && (
        <div className="askfred-modal-overlay" onClick={() => setOpen(false)}>
          <div className="askfred-modal" onClick={(e) => e.stopPropagation()}>
            <div className="askfred-modal-header">
              <div className="ff-ask-icon"><Sparkles size={15} /></div>
              <strong>AskFred</strong>
              <button className="askfred-close" onClick={() => setOpen(false)}><X size={16} /></button>
            </div>
            <div className="askfred-modal-body">
              <div className="askfred-bubble user"><span>{q}</span></div>
              <div className="askfred-bubble fred">
                <span className="ff-ask-icon sm"><Sparkles size={11} /></span>
                <span>{loading ? "Thinking…" : answer}</span>
              </div>
            </div>
            <div className="askfred-modal-input">
              <input
                placeholder="Ask another question…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && q.trim() && ask(q.trim())}
              />
              <button onClick={() => q.trim() && ask(q.trim())} disabled={!q.trim()}>
                <Sparkles size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="ff-ask-dock">
        <div className="ff-ask-icon"><Sparkles size={15} /></div>
        <div>
          <strong>AskFred</strong>
          <span>Ask anything about your meetings</span>
        </div>
        <div className="ff-ask-suggestions">
          {suggestions.map((s) => (
            <button key={s} onClick={() => ask(s)}>{s}</button>
          ))}
        </div>
        <button className="ff-ask-open" onClick={() => setOpen(true)}>
          Open AskFred <span>→</span>
        </button>
      </div>
    </>
  );
}
