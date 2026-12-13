"use client";
import { Send, Sparkles } from "lucide-react";
import { useState } from "react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

type Message = { role: "user" | "fred"; text: string };

const SUGGESTIONS = [
  "What are my open action items from this week?",
  "Summarize my meetings from last week",
  "Who spoke most in the Q4 planning meeting?",
  "What decisions were made in the engineering sprint review?",
];

export default function AskFredPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "fred", text: "Hi! I'm Fred, your AI meeting assistant. Ask me anything about your meetings, action items, or decisions." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask(question: string) {
    if (!question?.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, meeting_ids: [] }), // empty = all meetings
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "AI request failed");
      }
      const data = await res.json();
      setMessages((m) => [...m, { role: "fred", text: data.answer }]);
    } catch (e: any) {
      setMessages((m) => [...m, {
        role: "fred",
        text: e.message?.includes("GROQ_API_KEY")
          ? "⚠️ GROQ_API_KEY not configured. Add it to backend/.env"
          : `⚠️ ${e.message || "Something went wrong."}`,
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="fireflies-shell">
      <Sidebar />
      <section className="ff-main">
        <Topbar />
        <div className="ff-page askfred-page">
          <div className="ff-page-header">
            <div>
              <div className="ff-breadcrumb"><Sparkles size={13} /><strong>AskFred</strong></div>
              <h1>AskFred</h1>
              <p>Ask anything about your meetings, action items, and decisions.</p>
            </div>
          </div>

          <div className="askfred-chat">
            <div className="askfred-messages">
              {messages.map((m, i) => (
                <div key={i} className={`askfred-msg askfred-msg--${m.role}`}>
                  {m.role === "fred" && (
                    <div className="ff-ask-icon sm"><Sparkles size={12} /></div>
                  )}
                  <div className="askfred-msg-bubble">{m.text}</div>
                </div>
              ))}
              {loading && (
                <div className="askfred-msg askfred-msg--fred">
                  <div className="ff-ask-icon sm"><Sparkles size={12} /></div>
                  <div className="askfred-msg-bubble askfred-thinking">
                    <span /><span /><span />
                  </div>
                </div>
              )}
            </div>

            {messages.length === 1 && (
              <div className="askfred-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="askfred-suggestion-btn" onClick={() => ask(s)}>{s}</button>
                ))}
              </div>
            )}

            <div className="askfred-input-row">
              <input
                className="askfred-input"
                placeholder="Ask Fred anything about your meetings…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask(input)}
              />
              <button
                className="askfred-send-btn"
                onClick={() => ask(input)}
                disabled={!input.trim() || loading}
                aria-label="Send"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
