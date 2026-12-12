import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowUp, ChevronRight, Hash, Plus, X } from "lucide-react";
import { askMeetings } from "../home/home-data";
import type { NotebookMeeting } from "./notebook-data";
import styles from "./notebook.module.css";

type Props = {
  scope: string;
  meetings: NotebookMeeting[];
  mobileOpen: boolean;
  desktopOpen: boolean;
  close: () => void;
  pick: (meeting: NotebookMeeting) => void;
};

export default function NotebookAssistant({ scope, meetings, mobileOpen, desktopOpen, close, pick }: Props) {
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState("");
  const matches = question ? askMeetings(meetings, question).slice(0, /\blatest\b/i.test(question) ? 1 : 3) : [];

  function ask(event: FormEvent) {
    event.preventDefault();
    if (input.trim()) { setQuestion(input.trim()); setInput(""); }
  }

  return (
    <aside className={styles.assistant} data-desktop={desktopOpen} data-mobile={mobileOpen} aria-label="Ask Pip panel">
      <header className={styles.assistantHeader}>
        <img src="/landing/pip.jpg" width={26} height={26} alt="" /><h2>Ask Pip</h2>
        <button className={styles.icon} onClick={() => { setQuestion(""); setInput(""); }} aria-label="New conversation" title="New conversation"><Plus size={19} /></button>
        <button className={styles.icon} onClick={close} aria-label="Close Ask Pip" title="Close Ask Pip"><X size={18} /></button>
      </header>
      <div className={styles.conversation} aria-live="polite">
        {question ? <>
          <p className={styles.question}>{question}</p>
          <p className={styles.answerLabel}>{matches.length ? "From your saved meeting notes" : "No matching notes. Try a meeting title, topic, or participant."}</p>
          {matches.map(meeting => <button className={styles.answer} key={meeting.id} onClick={() => pick(meeting)}>
            <span><strong>{meeting.title}</strong><small>{meeting.summary}</small></span><ChevronRight size={16} />
          </button>)}
        </> : <div className={styles.askEmpty}>
          <img src="/landing/pip.jpg" width={55} height={55} alt="" />
          <h3>What came up in your meetings?</h3>
          <p>Find decisions and follow-ups in the notes from this view.</p>
          <button className={styles.secondary} onClick={() => setQuestion("Summarize the latest meeting")}>Summarize the latest meeting</button>
        </div>}
      </div>
      <form className={styles.composer} onSubmit={ask}>
        <span className={styles.scope}><Hash size={15} /> {scope}</span>
        <textarea aria-label="Ask about meetings" placeholder="Ask about the meetings in this view…" rows={3}
          value={input} onChange={event => setInput(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(event); } }} />
        <button className={styles.primary} disabled={!input.trim()} aria-label="Send question"><ArrowUp size={18} /></button>
      </form>
    </aside>
  );
}
