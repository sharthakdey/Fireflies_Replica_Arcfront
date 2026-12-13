"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownUp, ChevronRight, Inbox, MessageCircle, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { API_URL } from "../home/home-data";
import NotebookAssistant from "./notebook-assistant";
import { Channels, FilterMenu, NotebookHeader, WorkspaceRail } from "./notebook-controls";
import { AddMeetingDialog, AssignDialog, ChannelDialog, DeleteMeetingDialog, EditMeetingDialog, NotebookDialog, RecapDialog } from "./notebook-dialogs";
import { datesGrouped, EMPTY_FILTERS, filterMeetings, inView, LIBRARY_VIEWS, meetingDetails, SOURCES } from "./notebook-data";
import type { Channel, Filters, NotebookMeeting, View } from "./notebook-data";
import styles from "./notebook.module.css";

type Panel =
  | { kind: "add"; transcript?: boolean }
  | { kind: "channel" | "assign" }
  | { kind: "recap"; meeting: NotebookMeeting }
  | { kind: "edit"; meeting: NotebookMeeting }
  | { kind: "delete"; meeting: NotebookMeeting }
  | { kind: "info"; title: string; message: string };

const channelKey = "meetly-personal-channels";
const compactAssistant = "(max-width: 1050px)";

export default function Notebook({ initialSearch, addOnOpen, initialShared }: { initialSearch: string; addOnOpen: boolean; initialShared: boolean }) {
  const router = useRouter();
  const [meetings, setMeetings] = useState<NotebookMeeting[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<View>(initialShared ? "mine" : "all");
  const [shared, setShared] = useState(initialShared);
  const [query, setQuery] = useState(initialSearch);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialSearch));
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [oldest, setOldest] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [desktopAssistant, setDesktopAssistant] = useState(true);
  const [mobileAssistant, setMobileAssistant] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const request = new AbortController();
    setLoad("loading");
    fetch(`${API_URL}/meetings?sort=recent`, { signal: request.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Meetings unavailable");
        const result: NotebookMeeting[] = await response.json();
        if (!Array.isArray(result)) throw new Error("Invalid meeting list");
        if (!request.signal.aborted) { setMeetings(result); setLoad("ready"); }
      })
      .catch(() => { if (!request.signal.aborted) setLoad("error"); });
    return () => request.abort();
  }, [attempt]);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(channelKey) || "[]");
      if (Array.isArray(stored)) setChannels(stored.filter(channel => typeof channel?.name === "string" && Array.isArray(channel.meetingIds)));
    } catch { /* The library also works without browser storage. */ }
  }, []);

  useEffect(() => {
    setQuery(initialSearch);
    setSearchOpen(Boolean(initialSearch));
  }, [initialSearch]);

  useEffect(() => {
    if (!addOnOpen) return;
    setPanel({ kind: "add" });
    const url = new URL(window.location.href);
    url.searchParams.delete("add");
    window.history.replaceState(window.history.state, "", url);
  }, [addOnOpen]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        setFiltersOpen(false);
        setChannelsOpen(false);
        setMobileAssistant(false);
      }
      if (!event.ctrlKey && !event.metaKey) return;
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => search.current?.focus());
      }
      if (event.key.toLowerCase() === "j") {
        event.preventDefault();
        if (window.matchMedia(compactAssistant).matches) setMobileAssistant(open => !open);
        else setDesktopAssistant(open => !open);
      }
    }
    function outside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest("[data-filter-root]")) setFiltersOpen(false);
    }
    window.addEventListener("keydown", shortcut);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("pointerdown", outside);
    };
  }, []);

  const channel = channels.find(item => view === `channel:${item.name}`);
  const scope = channel?.name ?? LIBRARY_VIEWS.find(item => item.id === view)?.label ?? "All Meetings";
  const scoped = meetings.filter(meeting => inView(meeting, view, shared, channel));
  const filtered = filterMeetings(scoped, query, filters);
  const visible = oldest ? [...filtered].reverse() : filtered;
  const selectedIds = visible.filter(meeting => selected.has(meeting.id)).map(meeting => meeting.id);
  const groups = datesGrouped(visible);
  const close = () => setPanel(null);
  const add = () => setPanel({ kind: "add" });
  const pick = (meeting: NotebookMeeting) => setPanel({ kind: "recap", meeting });
  const info = (title: string, message: string) => setPanel({ kind: "info", title, message });

  function choose(next: View) {
    setView(next);
    setShared(false);
    setSelected(new Set());
    setChannelsOpen(false);
    list.current?.scrollTo({ top: 0 });
  }

  function showSearch() {
    setSearchOpen(true);
    requestAnimationFrame(() => search.current?.focus());
  }

  function toggleAssistant() {
    if (window.matchMedia(compactAssistant).matches) setMobileAssistant(open => !open);
    else setDesktopAssistant(open => !open);
  }

  function saveChannels(next: Channel[]) {
    try { localStorage.setItem(channelKey, JSON.stringify(next)); setChannels(next); return true; }
    catch { return false; }
  }

  function createChannel(name: string) {
    if (!name) return "Enter a channel name.";
    if (channels.some(item => item.name.toLowerCase() === name.toLowerCase())) return "A channel with that name already exists.";
    if (!saveChannels([...channels, { name, meetingIds: selectedIds }])) return "Couldn’t save the channel in this browser.";
    close();
    setSelected(new Set());
    setNotice(selectedIds.length ? `Added to new channel “${name}”.` : `Created “${name}”. Select meetings to add them.`);
  }

  function assignChannel(name: string) {
    if (!saveChannels(channels.map(item => item.name === name
      ? { ...item, meetingIds: Array.from(new Set([...item.meetingIds, ...selectedIds])) } : item))) return false;
    close();
    setSelected(new Set());
    setNotice(`Added to “${name}”.`);
    return true;
  }

  function select(ids: number[], checked: boolean) {
    setSelected(previous => {
      const next = new Set(previous);
      ids.forEach(id => checked ? next.add(id) : next.delete(id));
      return next;
    });
  }

  function meetingSaved(meeting: NotebookMeeting) {
    close();
    choose("all");
    setQuery("");
    setSearchOpen(false);
    setFilters(EMPTY_FILTERS);
    setOldest(false);
    window.history.replaceState(window.history.state, "", "/meetings");
    setAttempt(value => value + 1);
    setNotice(`Added “${meeting.title}” to All Meetings.`);
  }

  return (
    <div className={styles.workspace}>
      <WorkspaceRail assistant={toggleAssistant} chooseVoice={() => choose("voice")} info={info} />
      {channelsOpen && <button className={styles.drawerBackdrop} onClick={() => setChannelsOpen(false)} aria-label="Dismiss channels" />}
      <Channels channels={channels} choose={choose} view={view} addChannel={() => setPanel({ kind: "channel" })} expanded={channelsOpen} close={() => setChannelsOpen(false)} />
      <div className={styles.main}>
        <NotebookHeader showChannels={() => setChannelsOpen(open => !open)} channelsOpen={channelsOpen} search={showSearch}
          assistant={toggleAssistant} addMeeting={add} uploadTranscript={() => setPanel({ kind: "add", transcript: true })} info={info} latest={meetings[0]} />
        <div className={styles.content} data-assistant={desktopAssistant}>
          <main className={styles.library} aria-label={scope}>
            <div className={styles.libraryTools}>
              {view === "mine" && <div className={styles.switcher} role="group" aria-label="My Meetings view">
                <button aria-pressed={!shared} onClick={() => { setShared(false); setSelected(new Set()); }}>Hosted by me</button>
                <button aria-pressed={shared} onClick={() => { setShared(true); setSelected(new Set()); }}>Shared with me</button>
              </div>}
              <FilterMenu meetings={scoped} filters={filters} setFilters={setFilters} open={filtersOpen} toggle={() => setFiltersOpen(open => !open)} />
              <div className={styles.listActions}>
                <button className={styles.square} onClick={() => setOldest(value => !value)} aria-label={oldest ? "Sort newest first" : "Sort oldest first"}
                  title={oldest ? "Sort newest first" : "Sort oldest first"}><ArrowDownUp size={17} /></button>
                <button className={styles.square} onClick={showSearch} aria-label="Search meetings" title="Search meetings"><Search size={18} /></button>
              </div>
              {searchOpen && <div className={styles.inlineSearch}><Search size={17} /><input ref={search} value={query}
                onChange={event => setQuery(event.target.value)} placeholder="Search title, notes, or participant" aria-label="Search title, notes, or participant" />
                <button className={styles.icon} onClick={() => { setQuery(""); setSearchOpen(false); }} aria-label="Close meeting search"><X size={16} /></button></div>}
            </div>
            {selectedIds.length > 0 && <div className={styles.selection}>
              <span>{selectedIds.length} selected</span>
              <button onClick={() => setPanel({ kind: channels.length ? "assign" : "channel" })}>Add to channel</button>
              <button onClick={() => setSelected(new Set())}>Clear selection</button>
            </div>}
            <div className={styles.list} ref={list}>
              {load === "loading" ? <p className={styles.empty} role="status">Loading meetings…</p> :
                load === "error" ? <div className={styles.empty} role="alert"><Inbox size={26} /><h2>Couldn’t load meetings</h2><button className={styles.secondary} onClick={() => setAttempt(value => value + 1)}>Try again</button></div> :
                groups.length ? <>{groups.map(([key, group], index) => (
                  <section className={styles.day} key={key} aria-label={group.label}>
                    <header className={styles.dayHeader}>
                      <h2><label><input type="checkbox" checked={group.meetings.every(meeting => selected.has(meeting.id))}
                        onChange={event => select(group.meetings.map(meeting => meeting.id), event.target.checked)}
                        aria-label={`Select ${group.label} meetings`} />{group.label}</label></h2>
                      {index === 0 && <button onClick={() => info("Meeting feedback", "Meeting feedback is coming soon.")}><MessageCircle size={15} />Feedback</button>}
                    </header>
                    {group.meetings.map(meeting => {
                      const label = meeting.source === "upload" || meeting.source === "voice_agent" ? SOURCES[meeting.source] : null;
                      return <div className={styles.card} key={meeting.id} style={{ position: "relative" }}>
                        {channels.length > 0 && <input type="checkbox" className={styles.cardCheck} checked={selected.has(meeting.id)} onChange={event => select([meeting.id], event.target.checked)} aria-label={`Select ${meeting.title}`} />}
                        <button className={styles.meeting} onClick={() => router.push(`/meetings/${meeting.id}`)}>
                          <span className={styles.avatar} data-source={meeting.source} aria-hidden="true">{((meeting.host_name ?? "").trim()[0] || "M").toUpperCase()}</span>
                          <span className={styles.meetingCopy}>
                            <strong><span>{meeting.title}</span><ChevronRight size={14} /></strong>
                            <small>{meetingDetails(meeting)}</small>
                          </span>
                          {label && <span className={styles.source}>{label}</span>}
                        </button>
                        {/* edit / delete quick actions */}
                        <div style={{ display: "flex", gap: 2, padding: "0 8px", flexShrink: 0 }}>
                          <button title="Edit meeting" onClick={() => setPanel({ kind: "edit", meeting })} style={{ display: "grid", placeItems: "center", width: 30, height: 30, border: 0, borderRadius: 6, background: "transparent", color: "var(--muted)", cursor: "pointer" }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </button>
                          <button title="Delete meeting" onClick={() => setPanel({ kind: "delete", meeting })} style={{ display: "grid", placeItems: "center", width: 30, height: 30, border: 0, borderRadius: 6, background: "transparent", color: "var(--muted)", cursor: "pointer" }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                          </button>
                        </div>
                      </div>;
                    })}
                  </section>
                ))}<p className={styles.end}>You’ve reached the end of your meetings.</p></> :
                <div className={styles.empty}><Inbox size={26} /><h2>No meetings in this view</h2>
                  {query || Object.values(filters).some(Boolean) ? <button className={styles.secondary} onClick={() => { setQuery(""); setFilters(EMPTY_FILTERS); }}>Clear search and filters</button>
                    : view === "all" || (view === "mine" && !shared) ? <button className={styles.secondary} onClick={add}><Plus size={16} /> Add meeting</button> : null}</div>}
            </div>
          </main>
          {mobileAssistant && <button className={styles.assistantBackdrop} onClick={() => setMobileAssistant(false)} aria-label="Dismiss Ask Pip" />}
          <NotebookAssistant scope={scope} meetings={scoped} mobileOpen={mobileAssistant} desktopOpen={desktopAssistant}
            close={() => { setDesktopAssistant(false); setMobileAssistant(false); }} pick={pick} addMeeting={add}
            connect={() => info("Connect Slack and Gmail", "Slack and Gmail connections are coming soon.")} />
        </div>
      </div>
      {notice && <p className={styles.toast} role="status">{notice}</p>}
      {panel?.kind === "add" && <AddMeetingDialog close={close} saved={meetingSaved} startWithTranscript={panel.transcript} />}
      {panel?.kind === "channel" && <ChannelDialog close={close} create={createChannel} />}
      {panel?.kind === "assign" && <AssignDialog close={close} channels={channels} assign={assignChannel} />}
      {panel?.kind === "recap" && <RecapDialog close={close} meeting={panel.meeting} />}
      {panel?.kind === "edit" && <EditMeetingDialog
        meeting={panel.meeting}
        close={close}
        saved={updated => {
          setMeetings(prev => prev.map(m => m.id === updated.id ? updated : m));
          setNotice(`"${updated.title}" updated.`);
        }}
      />}
      {panel?.kind === "delete" && <DeleteMeetingDialog
        meeting={panel.meeting}
        close={close}
        deleted={id => {
          setMeetings(prev => prev.filter(m => m.id !== id));
          setNotice("Meeting deleted.");
        }}
      />}
      {panel?.kind === "info" && <NotebookDialog title={panel.title} close={close}>
        <p className={styles.recapMeta}>{panel.message}</p>{panel.title === "Workspace settings" && <Link href="/home" className={styles.textLink}>Open Home</Link>}
      </NotebookDialog>}
    </div>
  );
}
