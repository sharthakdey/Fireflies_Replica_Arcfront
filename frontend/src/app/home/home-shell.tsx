"use client";

import { Bell, Bot, CalendarCheck, CalendarPlus, ChartNoAxesColumn, ChevronDown, Download, House, Layers, ListChecks, Menu, Plus, Rss, Search, Settings, Smile, Sparkles, Star, UserRoundPlus, Video, X, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import ThemeSwitch from "../workspace-theme";
import { API_URL } from "./home-data";
import type { Meeting, Panel } from "./home-data";
import { HomeDialogs } from "./home-dialogs";
import briefStyles from "./daily-brief/brief.module.css";
import s from "./home.module.css";
import chatStyles from "./chat.module.css";

type Chat = { id: string; question: string; answer?: string; loading?: boolean; followUps?: { question: string; answer?: string; loading?: boolean }[] };
const greeting = /^(hi|hey|hello|good (morning|afternoon|evening))[!.\s]*$/i;
type Workspace = {
  meetings: Meeting[]; state: "loading" | "ready" | "error"; reload: () => void;
  pick: (meeting: Meeting) => void; connector: (title: string) => void;
  chat: Chat | undefined; ask: (question: string) => void;
};
const Context = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("Assistant layout is required");
  return value;
}
const links = [
  { href: "/home/daily-brief", label: "Daily Brief", icon: Rss },
  { href: "/home/meeting-prep", label: "Meeting Prep", icon: CalendarCheck },
  { href: "/home/meeting-prep?schedule=1", label: "Scheduler", icon: CalendarPlus },
  { href: "/home/tasks", label: "Task Manager", icon: ListChecks },
];

export default function AssistantShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [state, setState] = useState<Workspace["state"]>("loading");
  const [version, setVersion] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [read, setRead] = useState(false);
  const [notice, setNotice] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [history, setHistory] = useState<Chat[]>([]);
  const [active, setActive] = useState<string>();
  const [searchChats, setSearchChats] = useState(false);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    setState("loading");
    fetch(`${API_URL}/meetings?sort=recent`, { signal: request.signal, cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("Meetings unavailable");
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error("Invalid meetings response");
      if (!request.signal.aborted) { setMeetings(rows); setState("ready"); }
    }).catch(() => { if (!request.signal.aborted) setState("error"); });
    return () => request.abort();
  }, [version]);
  useEffect(() => {
    try { setFeedback(!localStorage.getItem("meetly-sidebar-feedback")); } catch { setFeedback(true); }
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("meetly-chats") ?? "[]");
      if (Array.isArray(saved)) setHistory(saved.filter(row => typeof row?.id === "string" && typeof row.question === "string"));
    } catch {}
  }, []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (event.key.toLowerCase() === "k") { event.preventDefault(); setPanel({ kind: "search" }); }
      if (event.key.toLowerCase() === "j") {
        event.preventDefault();
        if (pathname === "/home") document.getElementById("home-ask-input")?.focus();
        else router.push("/home");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pathname, router]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function ask(question: string) {
    const current = history.find(row => row.id === active);

    if (current) {
      // Add follow-up with loading state
      const updated: Chat = {
        ...current,
        followUps: [...(current.followUps ?? []), { question, loading: true }],
      };
      const next = [updated, ...history.filter(r => r.id !== current.id)].slice(0, 24);
      setHistory(next);
      setActive(updated.id);
      try { localStorage.setItem("meetly-chats", JSON.stringify(next)); } catch {}

      // Call AI
      const fIdx = updated.followUps!.length - 1;
      fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, meeting_ids: [] }),
      })
        .then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(e?.detail || "AI error")))
        .then(data => {
          setHistory(prev => {
            const chat = prev.find(r => r.id === updated.id);
            if (!chat) return prev;
            const fus = [...(chat.followUps ?? [])];
            fus[fIdx] = { question, answer: data.answer };
            const updated2 = { ...chat, followUps: fus };
            const next2 = [updated2, ...prev.filter(r => r.id !== updated2.id)];
            try { localStorage.setItem("meetly-chats", JSON.stringify(next2)); } catch {}
            return next2;
          });
        })
        .catch(err => {
          setHistory(prev => {
            const chat = prev.find(r => r.id === updated.id);
            if (!chat) return prev;
            const fus = [...(chat.followUps ?? [])];
            fus[fIdx] = { question, answer: `⚠️ ${typeof err === "string" ? err : "AI request failed. Check GROQ_API_KEY in backend/.env"}` };
            const updated2 = { ...chat, followUps: fus };
            return [updated2, ...prev.filter(r => r.id !== updated2.id)];
          });
        });
    } else {
      // New chat
      const chat: Chat = { id: crypto.randomUUID(), question, loading: true };
      const next = [chat, ...history].slice(0, 24);
      setHistory(next);
      setActive(chat.id);
      try { localStorage.setItem("meetly-chats", JSON.stringify(next)); } catch {}

      fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, meeting_ids: [] }),
      })
        .then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(e?.detail || "AI error")))
        .then(data => {
          setHistory(prev => {
            const updated = { ...chat, loading: false, answer: data.answer };
            const next2 = [updated, ...prev.filter(r => r.id !== chat.id)];
            try { localStorage.setItem("meetly-chats", JSON.stringify(next2)); } catch {}
            return next2;
          });
        })
        .catch(err => {
          setHistory(prev => {
            const updated = { ...chat, loading: false, answer: `⚠️ ${typeof err === "string" ? err : "AI request failed. Check GROQ_API_KEY in backend/.env"}` };
            return [updated, ...prev.filter(r => r.id !== chat.id)];
          });
        });
    }
  }
  const connector = (title: string) => setPanel({ kind: "preview", title, description: "This connector is planned. You can search and review meeting notes in this workspace today." });
  const value = {
    meetings, state, reload: () => setVersion(n => n + 1), connector,
    pick: (meeting: Meeting) => setPanel({ kind: "meeting", meeting }), chat: history.find(row => row.id === active), ask,
  };
  const unread = !read && meetings.some(meeting => meeting.summary.trim());
  const settings = () => setPanel({ kind: "settings" });
  function closeFeedback(value: string) {
    try { localStorage.setItem("meetly-sidebar-feedback", value); } catch {}
    setFeedback(false);
    if (value !== "dismissed") setNotice("Thanks for your feedback.");
  }
  return <Context.Provider value={value}>
    <div className={`${s.workspace} ${chatStyles.workspace}`} data-assistant-shell>
      <aside className={s.rail} aria-label="Workspace navigation">
        <button className={s.brand} onClick={settings} aria-label="Sharthak’s profile" title="Sharthak’s profile">S</button>
        <nav className={s.railGroup} aria-label="Workspace">
          <Link href="/home" aria-label="Home" title="Home" aria-current={pathname === "/home" ? "page" : undefined}><House /></Link>
          <Link href="/meetings" aria-label="Meetings" title="Meetings"><Video /></Link>
          <Link href="/home/meeting-prep?schedule=1" aria-label="Scheduler" title="Scheduler"><CalendarPlus /></Link>
          <Link href="/home" aria-label="Ask Pip" title="Ask Pip" onClick={() => setActive(undefined)}><Sparkles /></Link>
        </nav>
        <nav className={s.railGroup} aria-label="Workspace tools">
          <button onClick={() => setPanel({ kind: "analytics" })} aria-label="Analytics" title="Analytics"><ChartNoAxesColumn /></button>
          <button onClick={() => connector("Voice agents")} aria-label="Voice agents" title="Voice agents"><Bot /></button>
        </nav>
        <nav className={s.railGroup} aria-label="Integrations">
          <button className={s.railBolt} onClick={() => connector("Integrations")} aria-label="Integrations" title="Integrations"><Zap /></button>
        </nav>
        <nav className={s.railEnd} aria-label="Account tools">
          <button onClick={() => setPanel({ kind: "invite" })} aria-label="Invite teammates" title="Invite teammates"><UserRoundPlus /></button>
          <button onClick={() => connector("Desktop app")} aria-label="Desktop app" title="Desktop app"><Download /></button>
          <button onClick={() => connector("Connectors")} aria-label="Open workspace connectors" title="Connectors"><Layers /></button>
          <button onClick={settings} aria-label="Workspace settings" title="Workspace settings"><Settings /></button>
          <button onClick={() => { setDrawer(true); setFeedback(true); }} aria-label="Give feedback" title="Give feedback"><Smile /></button>
        </nav>
      </aside>
      {drawer && <button className={s.scrim} onClick={() => setDrawer(false)} aria-label="Dismiss assistant navigation" />}
      <aside className={s.sidebar} id="assistant-navigation" data-open={drawer}>
        <nav aria-label="Assistant tools" className={s.nav}>
          <Link href="/home" onClick={() => { setActive(undefined); setDrawer(false); }} aria-current={pathname === "/home" ? "page" : undefined}><Plus size={19} />New Chat</Link>
          {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setDrawer(false)} aria-current={pathname === href ? "page" : undefined}><Icon size={18} />{label}</Link>)}
          <button onClick={() => { setDrawer(false); connector("Email Assistant"); }}><img src="/sidebar/gmail.svg" width={16} height={16} alt="" />Email Assistant</button>
          <button onClick={() => { setDrawer(false); connector("Slack Assistant"); }}><img src="/sidebar/slack.png" width={16} height={16} alt="" />Slack Assistant</button>
        </nav>
        <section className={s.chats} aria-label="Chat history">
          <header><h2>Chats</h2><button className={s.iconButton} aria-label="Search chats" onClick={() => setSearchChats(open => !open)}>{searchChats ? <X size={16} /> : <Search size={16} />}</button></header>
          {searchChats && <input className={s.chatSearch} aria-label="Filter chat history" placeholder="Search chats" value={query} onChange={event => setQuery(event.target.value)} />}
          {history.filter(row => row.question.toLowerCase().includes(searchChats ? query.toLowerCase() : "")).map(row =>
            <Link key={row.id} href="/home" title={row.question} aria-current={active === row.id && pathname === "/home" ? "true" : undefined} onClick={() => { setActive(row.id); setDrawer(false); }}>{greeting.test(row.question) ? "Friendly greeting" : row.question}</Link>)}
          {!history.length && <p>Saved questions appear here.</p>}
        </section>
        <div className={s.sidebarFooter}>
          {feedback && <section className={s.feedback} aria-label="Home feedback">
            <header><p>Did you like the new Home?</p><button onClick={() => closeFeedback("dismissed")} aria-label="Dismiss feedback"><X size={14} /></button></header>
            <div>{[1, 2, 3, 4, 5].map(rating => <button key={rating} onClick={() => closeFeedback(String(rating))} aria-label={`Rate Home ${rating} out of 5`}><Star size={16} fill="currentColor" /></button>)}</div>
          </section>}
          <button className={s.connect} onClick={() => { setDrawer(false); connector("Connectors"); }}><Layers size={17} />Connectors</button>
        </div>
      </aside>
      <div className={`${s.main} ${chatStyles.canvas} ${pathname === "/home/daily-brief" ? briefStyles.canvas : ""}`} data-chat={pathname === "/home"}>
        <header className={`${s.toolbar} ${chatStyles.toolbar}`}>
          <button className={s.menuButton} aria-label="Assistant navigation" aria-expanded={drawer} aria-controls="assistant-navigation" onClick={() => setDrawer(open => !open)}><Menu size={20} /></button>
          <div className={`${s.tools} ${chatStyles.actions}`}>
            <button className={s.iconButton} onClick={() => setPanel({ kind: "search" })} aria-label="Search meetings" title="Search meetings"><Search size={19} /></button>
            <ThemeSwitch className={s.iconButton} />
            <span className={chatStyles.toolbarDivider} aria-hidden="true" />
            <button className={s.iconButton} onClick={() => setPanel({ kind: "notifications" })} aria-label="Notifications" title="Notifications"><Bell size={19} />{unread && <i />}</button>
            <details className={s.capture} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
              <summary className={s.primary} aria-label="Capture"><Video size={17} /><span>Capture</span><ChevronDown size={13} /></summary>
              <div>{[["/meetings?add=1", "Add meeting"], ["/home/meeting-prep?schedule=1", "Schedule meeting"]].map(([href, title]) => <Link key={href} href={href} onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}>{title}</Link>)}</div>
            </details>
          </div>
        </header>
        <main className={s.scroll}>{children}</main>
      </div>
      {panel && <HomeDialogs panel={panel} meetings={meetings} unread={unread} open={setPanel} close={() => setPanel(null)} markRead={() => setRead(true)} notify={setNotice} />}
      {notice && <p className={s.toast} role="status">{notice}</p>}
    </div>
  </Context.Provider>;
}

export { greeting };
