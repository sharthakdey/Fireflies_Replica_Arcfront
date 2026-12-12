"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell, CalendarDays, CheckSquare2, ChevronDown, CircleHelp, Clock3, FileText, Folder,
  Home, Inbox, LayoutGrid, ListFilter, MessageCircleQuestion, MoreHorizontal, Plus, Search,
  Settings2, Share2, Sparkles, SlidersHorizontal, Upload, Users,
} from "lucide-react";

type Participant = { id: number; name: string };
type Meeting = { id: number; title: string; meeting_date: string; duration_seconds: number; summary: string; participants: Participant[] };
type Stats = { total_meetings: number; total_duration_seconds: number; total_participants: number };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const formatDuration = (seconds: number) => `${Math.round(seconds / 60)} min`;
const formatDate = (value: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
const formatTime = (value: string) => new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(value));

function dateGroup(value: string) {
  const date = new Date(value);
  const today = new Date();
  const difference = Math.floor((today.getTime() - date.getTime()) / 86_400_000);
  if (difference === 0) return "Today";
  if (difference === 1) return "Yesterday";
  return formatDate(value);
}

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [stats, setStats] = useState<Stats>({ total_meetings: 0, total_duration_seconds: 0, total_participants: 0 });
  const [search, setSearch] = useState("");
  const [participant, setParticipant] = useState("");
  const [sort, setSort] = useState("recent");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({ search, participant, sort });
    Promise.all([
      fetch(`${API_URL}/meetings?${params}`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API_URL}/dashboard/stats`, { signal: controller.signal }).then((response) => response.json()),
    ])
      .then(([meetingData, statsData]) => { setMeetings(meetingData); setStats(statsData); setError(""); })
      .catch((reason) => { if (reason.name !== "AbortError") setError("Could not connect to the Meetly API."); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [search, participant, sort]);

  const totalHours = useMemo(() => {
    const minutes = Math.round(stats.total_duration_seconds / 60);
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }, [stats.total_duration_seconds]);

  const groupedMeetings = useMemo(() => meetings.reduce<Record<string, Meeting[]>>((groups, meeting) => {
    const group = dateGroup(meeting.meeting_date);
    groups[group] = [...(groups[group] ?? []), meeting];
    return groups;
  }, {}), [meetings]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Sparkles size={15} strokeWidth={2.6} /></span><span>meetly</span></div>
        <button className="workspace-switcher"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Sharthak&apos;s workspace</strong><small>Personal workspace</small></span><ChevronDown size={14} /></button>
        <nav className="nav-list" aria-label="Primary navigation">
          <a className="nav-item" href="/meetings"><Home size={16} />Home</a>
          <a className="nav-item active" href="/meetings"><Inbox size={16} />Meetings</a>
          <a className="nav-item" href="/meetings"><MessageCircleQuestion size={16} />AskFred</a>
          <div className="nav-label">Your meetings</div>
          <a className="nav-item nested active-soft" href="/meetings"><span className="nav-dot purple-dot" />My meetings <span className="nav-count">{stats.total_meetings}</span></a>
          <a className="nav-item nested" href="/meetings"><LayoutGrid size={15} />All meetings</a>
          <a className="nav-item nested" href="/meetings"><Share2 size={15} />Shared with me</a>
          <div className="nav-label channel-label"><span>Channels</span><button aria-label="Add channel"><Plus size={13} /></button></div>
          <a className="nav-item nested muted" href="/meetings"><Folder size={15} />Product team</a>
          <a className="nav-item nested muted" href="/meetings"><Folder size={15} />Customer calls</a>
        </nav>
        <div className="sidebar-footer"><a className="nav-item" href="/meetings"><Settings2 size={16} />Settings</a><a className="nav-item" href="/meetings"><CircleHelp size={16} />Help center</a><div className="profile-card"><span className="profile-avatar">SD</span><span><strong>Sharthak Dey</strong><small>Free workspace</small></span><MoreHorizontal size={16} /></div></div>
      </aside>

      <section className="content">
        <header className="topbar"><div className="topbar-search"><Search size={16} /><input aria-label="Global search" placeholder="Search meetings, transcripts, or ask Fred" /></div><div className="top-actions"><button className="top-icon" aria-label="Notifications"><Bell size={17} /></button><button className="top-avatar" aria-label="Open profile">SD</button></div></header>
        <div className="page-content">
          <div className="page-heading"><div><div className="breadcrumb"><Inbox size={13} /> Meetings <span>/</span> My meetings</div><h1>My meetings</h1><p className="subtitle">Your meeting notebook, organized and ready to revisit.</p></div><div className="heading-actions"><button className="secondary-button"><Upload size={15} />Upload</button><button className="primary-button"><Plus size={16} />New meeting</button></div></div>
          <div className="saved-time-banner"><div className="saved-time-icon"><Clock3 size={17} /></div><div><strong>{totalHours} of conversation captured</strong><span>{stats.total_meetings} meetings across your workspace</span></div><button>View activity <span>→</span></button></div>
          <div className="notebook-layout">
            <section className="meetings-panel">
              <div className="meeting-tabs"><button className="tab active">My meetings <span>{stats.total_meetings}</span></button><button className="tab">All meetings</button><button className="tab">Shared with me</button></div>
              <div className="list-toolbar"><div className="meeting-count"><strong>{meetings.length} meetings</strong><span>Most recent activity</span></div><div className="toolbar-controls"><label className="compact-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this list" /></label><input className="participant-filter" value={participant} onChange={(event) => setParticipant(event.target.value)} placeholder="Participant" /><button className="filter-button"><SlidersHorizontal size={14} />Filters</button><label className="sort-control"><ListFilter size={14} /><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Recent</option><option value="oldest">Oldest</option></select></label></div></div>
              {error ? <div className="state error-state"><strong>Couldn&apos;t load meetings</strong><span>{error}</span></div> : loading ? <div className="state">Loading your meetings…</div> : meetings.length === 0 ? <div className="state"><strong>No meetings found</strong><span>Try changing your search or filters.</span></div> : <div className="meeting-groups">{Object.entries(groupedMeetings).map(([group, groupMeetings]) => <div className="meeting-group" key={group}><div className="group-heading"><CalendarDays size={14} /><span>{group}</span><div /></div>{groupMeetings.map((meeting) => <a className="meeting-row" href={`/meetings/${meeting.id}`} key={meeting.id}><div className="meeting-kind"><FileText size={16} /></div><div className="meeting-copy"><div className="meeting-title-line"><h3>{meeting.title}</h3><span className="meeting-status">Processed</span></div><p>{formatTime(meeting.meeting_date)} <span>·</span> {formatDuration(meeting.duration_seconds)} <span>·</span> {meeting.participants.length} participants</p><small>{meeting.summary}</small></div><div className="meeting-row-right"><div className="participant-stack">{meeting.participants.map((person, index) => <span key={person.id} style={{ zIndex: meeting.participants.length - index }} title={person.name}>{person.name.split(" ").map((part) => part[0]).join("")}</span>)}</div><button className="row-menu" aria-label={`More actions for ${meeting.title}`}><MoreHorizontal size={17} /></button></div></a>)}</div>)}</div>}
            </section>
            <aside className="askfred-card"><div className="askfred-heading"><div className="askfred-icon"><Sparkles size={16} /></div><div><strong>AskFred</strong><span>Ask anything about your meetings</span></div><button aria-label="AskFred options"><MoreHorizontal size={16} /></button></div><div className="askfred-body"><p>Get quick answers from your meeting library.</p><div className="suggestion-list"><button><CheckSquare2 size={14} />What are my open action items?</button><button><FileText size={14} />Summarize this week&apos;s meetings</button><button><Users size={14} />What topics came up recently?</button></div></div><div className="askfred-input"><input placeholder="Ask a question…" aria-label="AskFred question" /><Sparkles size={15} /></div></aside>
          </div>
        </div>
      </section>
    </main>
  );
}

