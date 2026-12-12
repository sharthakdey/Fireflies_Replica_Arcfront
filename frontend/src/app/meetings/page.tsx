"use client";

import { useEffect, useMemo, useState } from "react";

type Participant = { id: number; name: string };
type Meeting = { id: number; title: string; meeting_date: string; duration_seconds: number; summary: string; participants: Participant[] };
type Stats = { total_meetings: number; total_duration_seconds: number; total_participants: number };
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const formatDuration = (seconds: number) => `${Math.round(seconds / 60)} min`;
const formatDate = (value: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [stats, setStats] = useState<Stats>({ total_meetings: 0, total_duration_seconds: 0, total_participants: 0 });
  const [search, setSearch] = useState(""); const [participant, setParticipant] = useState(""); const [sort, setSort] = useState("recent"); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); const params = new URLSearchParams({ search, participant, sort });
    Promise.all([fetch(`${API_URL}/meetings?${params}`, { signal: controller.signal }).then((r) => r.json()), fetch(`${API_URL}/dashboard/stats`, { signal: controller.signal }).then((r) => r.json())])
      .then(([meetingData, statsData]) => { setMeetings(meetingData); setStats(statsData); setError(""); })
      .catch((reason) => { if (reason.name !== "AbortError") setError("Could not connect to the Meetly API."); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [search, participant, sort]);
  const totalMinutes = useMemo(() => Math.round(stats.total_duration_seconds / 60), [stats.total_duration_seconds]);
  return <main className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">M</span><span>meetly</span></div><div className="workspace"><span className="workspace-avatar">S</span><div><strong>Sharthak&apos;s workspace</strong><small>Personal workspace</small></div><span className="chevron">⌄</span></div><nav className="nav-list"><a className="nav-item active" href="/meetings"><span>▦</span>Meetings</a><a className="nav-item" href="/meetings"><span>◎</span>All meetings</a><a className="nav-item muted" href="/meetings"><span>◌</span>Shared with me</a><div className="nav-label">Workspace</div><a className="nav-item muted" href="/meetings"><span>◇</span>Channels</a><a className="nav-item muted" href="/meetings"><span>◷</span>Upcoming</a></nav><div className="sidebar-footer"><a className="nav-item muted" href="/meetings"><span>⚙</span>Settings</a><a className="nav-item muted" href="/meetings"><span>?</span>Help center</a></div></aside>
    <section className="content"><header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> Meetings</div><div className="top-actions"><button className="icon-button" aria-label="Notifications">♢</button><div className="profile">SD</div></div></header><div className="page-content"><div className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>Meetings</h1><p className="subtitle">Review conversations, decisions, and next steps in one place.</p></div><button className="primary-button">＋ New meeting</button></div>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon purple">▦</span><div><span>Total meetings</span><strong>{stats.total_meetings}</strong></div></div><div className="stat-card"><span className="stat-icon blue">◷</span><div><span>Total duration</span><strong>{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</strong></div></div><div className="stat-card"><span className="stat-icon green">♧</span><div><span>Participants</span><strong>{stats.total_participants}</strong></div></div><div className="stat-card"><span className="stat-icon orange">✓</span><div><span>Action items</span><strong>—</strong></div></div></div>
      <div className="library-card"><div className="library-toolbar"><div><h2>Recent meetings</h2><p>{meetings.length} meetings in your library</p></div><div className="toolbar-controls"><label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search meetings" /></label><input className="filter-input" value={participant} onChange={(event) => setParticipant(event.target.value)} placeholder="Participant" /><select className="sort-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Most recent</option><option value="oldest">Oldest first</option></select></div></div>{error ? <div className="state error-state"><strong>API unavailable</strong><span>{error} Start the backend and refresh this page.</span></div> : loading ? <div className="state">Loading meetings…</div> : meetings.length === 0 ? <div className="state"><strong>No meetings found</strong><span>Try changing your search or filters.</span></div> : <div className="meeting-list">{meetings.map((meeting) => <a className="meeting-row" href={`/meetings/${meeting.id}`} key={meeting.id}><div className="meeting-main"><div className="meeting-type">MEETING</div><h3>{meeting.title}</h3><p>{meeting.summary}</p></div><div className="meeting-meta"><span>{formatDate(meeting.meeting_date)}</span><span>{formatDuration(meeting.duration_seconds)}</span><div className="participant-stack">{meeting.participants.map((person, index) => <span key={person.id} style={{ zIndex: meeting.participants.length - index }} title={person.name}>{person.name.split(" ").map((part) => part[0]).join("")}</span>)}</div><span className="row-arrow">→</span></div></a>)}</div>}</div>
    </div></section>
  </main>;
}

