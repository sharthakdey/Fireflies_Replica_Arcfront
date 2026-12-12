import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, CalendarPlus, ChevronRight, Hash, Layers, Plus, Sparkles, X } from "lucide-react";
import { askMeetings } from "../home/home-data";
import { brands } from "../home/chat-brands";
import { WORKSPACE_HOST } from "./notebook-data";
import type { NotebookMeeting } from "./notebook-data";
import styles from "./notebook.module.css";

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

export default function NotebookAssistant({ scope, meetings, mobileOpen, desktopOpen, close, pick, addMeeting, connect }: Props) {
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
        <img src="/landing/pip.jpg" width={22} height={22} alt="" /><h2>Ask Pip</h2>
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
        </> : <>
          <section className={styles.connectCard}>
            <div className={styles.connectorIcons} aria-hidden="true">
              <img src={brands.Slack} width={34} height={34} alt="" />
              <img src={brands.Gmail} width={34} height={34} alt="" />
            </div>
            <p><strong>Connect Slack and Gmail</strong> — get answers with more context.</p>
            <button onClick={connect}>Connect</button>
          </section>
          <section className={styles.schedulerCard}>
            <span><CalendarPlus size={19} /></span>
            <div><strong>Meetly Scheduler</strong><p>Prepare for upcoming meetings. <Link href="/home/meeting-prep?schedule=1">Try now</Link></p></div>
          </section>
          <div className={styles.askEmpty}>
            <Sparkles size={28} aria-hidden="true" />
            <h3>Hi {WORKSPACE_HOST}!<br /><span>Get ready for your meeting</span></h3>
            <button className={styles.secondary} onClick={() => setQuestion("Summarize the latest meeting")}>Summarize the latest meeting</button>
          </div>
        </>}
      </div>
      <footer className={styles.askFooter}>
        <form className={styles.composer} onSubmit={ask}>
          <span className={styles.scope}><Hash size={15} /> {scope}</span>
          <textarea aria-label="Ask about meetings" placeholder="Ask anything about these meetings…" rows={2}
            value={input} onChange={event => setInput(event.target.value)}
            onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(event); } }} />
          <div className={styles.composerActions}>
            <button type="button" className={styles.icon} onClick={addMeeting} aria-label="Add meeting to notebook" title="Add meeting"><Plus size={19} /></button>
            <button type="button" className={styles.icon} onClick={connect} aria-label="Show connectors" title="Connectors"><Layers size={18} /></button>
            <button className={styles.primary} disabled={!input.trim()} aria-label="Send question"><ArrowUp size={19} /></button>
          </div>
        </form>
      </footer>
    </aside>
  );
}
