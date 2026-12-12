"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell, CalendarDays, ChevronDown, CircleHelp, FileAudio, Folder, Home, Inbox,
  LayoutGrid, ListFilter, MoreHorizontal, Plus, Search, Settings2, Share2,
  Sparkles, SlidersHorizontal, Upload, Users,
} from "lucide-react";

type Participant = { id: number; name: string };
type Meeting = { id: number; title: string; meeting_date: string; duration_seconds: number; summary: string; participants: Participant[] };
type Stats = { total_meetings: number; total_duration_seconds: number; total_participants: number };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const dateFormat = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });
const initials = (name: string) => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const difference = Math.floor((today.getTime() - date.getTime()) / 86_400_000);
  if (difference === 0) return "Today";
  if (difference === 1) return "Yesterday";
  return dateFormat.format(date);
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
    const query = new URLSearchParams({ search, participant, sort });
    setLoading(true);
    Promise.all([
      fetch(`${API_URL}/meetings?${query}`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API_URL}/dashboard/stats`, { signal: controller.signal }).then((response) => response.json()),
    ])
      .then(([meetingData, statsData]) => { setMeetings(meetingData); setStats(statsData); setError(""); })
      .catch((reason) => { if (reason.name !== "AbortError") setError("Could not connect to the Meetly API."); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [search, participant, sort]);

  const groupedMeetings = useMemo(() => meetings.reduce<Record<string, Meeting[]>>((groups, meeting) => {
    const label = dayLabel(meeting.meeting_date);
    groups[label] = [...(groups[label] ?? []), meeting];
    return groups;
  }, {}), [meetings]);

  const capturedHours = `${Math.floor(stats.total_duration_seconds / 3600)}h ${Math.round(stats.total_duration_seconds / 60) % 60}m`;

  return (
    <main className="fireflies-shell">
      <aside className="ff-sidebar">
        <div className="ff-brand"><span className="ff-brand-mark"><Sparkles size={14} /></span><span>meetly</span></div>
        <button className="ff-workspace"><span className="ff-workspace-avatar">S</span><span><strong>Sharthak&apos;s workspace</strong><small>Personal workspace</small></span><ChevronDown size={14} /></button>

        <nav className="ff-nav" aria-label="Workspace navigation">
          <a className="ff-nav-item ff-home-link" href="/home" aria-label="Home" title="Home"><Home size={16} /><span>Home</span></a>
          <a className="ff-nav-item active" href="/meetings"><Inbox size={16} />Meetings</a>
          <a className="ff-nav-item" href="/meetings"><Sparkles size={16} />AskFred</a>
          <a className="ff-nav-item" href="/meetings"><LayoutGrid size={16} />Analytics</a>
          <div className="ff-nav-heading">Meetings</div>
          <a className="ff-nav-item sub active-sub" href="/meetings"><span className="ff-purple-dot" />My meetings <em>{stats.total_meetings}</em></a>
          <a className="ff-nav-item sub" href="/meetings"><Users size={15} />All meetings</a>
          <a className="ff-nav-item sub" href="/meetings"><Share2 size={15} />Shared with me</a>
          <a className="ff-nav-item sub" href="/meetings"><FileAudio size={15} />Voice Agent meetings</a>
          <div className="ff-nav-heading ff-channel-heading"><span>Channels</span><button aria-label="Add channel"><Plus size={13} /></button></div>
          <a className="ff-nav-item sub channel" href="/meetings"><Folder size={15} />Product team</a>
          <a className="ff-nav-item sub channel" href="/meetings"><Folder size={15} />Customer calls</a>
        </nav>

        <div className="ff-sidebar-bottom"><a className="ff-nav-item" href="/meetings"><Settings2 size={16} />Settings</a><a className="ff-nav-item" href="/meetings"><CircleHelp size={16} />Help center</a><div className="ff-user"><span>SD</span><div><strong>Sharthak Dey</strong><small>Free plan</small></div><MoreHorizontal size={16} /></div></div>
      </aside>

      <section className="ff-main">
        <header className="ff-topbar"><label className="ff-global-search"><Search size={16} /><input aria-label="Global search" placeholder="Search meetings or ask Fred" /></label><div className="ff-top-actions"><button className="ff-credit-button"><Sparkles size={14} />Get AI credits</button><button className="ff-invite-button"><Users size={14} />Invite teammates</button><button className="ff-bell" aria-label="Notifications"><Bell size={17} /></button><button className="ff-user-avatar" aria-label="Profile">SD</button></div></header>

        <div className="ff-page">
          <div className="ff-page-header"><div><div className="ff-breadcrumb"><Inbox size={13} /><span>Meetings</span><span>/</span><strong>My meetings</strong></div><h1>Meetings</h1><p>Review your recorded conversations, notes, and follow-ups.</p></div><div className="ff-header-actions"><button className="ff-outline-button"><Upload size={14} />Upload</button><button className="ff-primary-button"><Plus size={15} />New capture</button></div></div>

          <div className="ff-saving-note"><span className="ff-saving-dot" /><strong>{capturedHours} captured</strong><span>across {stats.total_meetings} meetings in your workspace</span></div>

          <div className="ff-view-tabs"><button className="selected">My meetings <span>{stats.total_meetings}</span></button><button>All meetings</button><button>Shared with me</button></div>
          <div className="ff-list-header"><strong>{meetings.length} meetings</strong><div className="ff-list-actions"><label className="ff-list-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search meetings" /></label><input className="ff-participant" value={participant} onChange={(event) => setParticipant(event.target.value)} placeholder="Participant" /><button className="ff-filter"><SlidersHorizontal size={14} />Filters</button><label className="ff-sort"><ListFilter size={14} /><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Recent</option><option value="oldest">Oldest</option></select></label></div></div>

          {error ? <div className="ff-empty"><strong>Couldn&apos;t load your meetings</strong><span>{error}</span></div> : loading ? <div className="ff-empty">Loading meetings…</div> : meetings.length === 0 ? <div className="ff-empty"><strong>No meetings found</strong><span>Try another search or filter.</span></div> : <div className="ff-meeting-list">{Object.entries(groupedMeetings).map(([label, group]) => <section className="ff-day-group" key={label}><div className="ff-day-heading"><CalendarDays size={14} /><strong>{label}</strong><span>{group.length} meeting{group.length === 1 ? "" : "s"}</span></div>{group.map((meeting) => <a className="ff-meeting-row" href={`/meetings/${meeting.id}`} key={meeting.id}><div className="ff-meeting-avatar">{initials(meeting.participants[0]?.name ?? meeting.title)}</div><div className="ff-meeting-details"><h2>{meeting.title}</h2><p>{meeting.participants[0]?.name ?? "Meetly workspace"} <span>·</span> {meeting.participants.length} participants</p></div><div className="ff-meeting-time"><strong>{timeFormat.format(new Date(meeting.meeting_date))}</strong><span>{formatDuration(meeting.duration_seconds)}</span></div><div className="ff-row-people">{meeting.participants.slice(0, 3).map((person) => <span key={person.id} title={person.name}>{initials(person.name)}</span>)}</div><button className="ff-row-menu" aria-label={`More actions for ${meeting.title}`}><MoreHorizontal size={17} /></button></a>)}</section>)}</div>}
        </div>

        <div className="ff-ask-dock"><div className="ff-ask-icon"><Sparkles size={15} /></div><div><strong>AskFred</strong><span>Ask anything about your meetings</span></div><div className="ff-ask-suggestions"><button>What are my open action items?</button><button>Summarize this week</button></div><button className="ff-ask-open">Open AskFred <span>→</span></button></div>
      </section>
    </main>
  );
}

