import { useRef, useState } from "react";
import Link from "next/link";
import {
  Bell, Bot, CalendarDays, CalendarPlus, ChartNoAxesColumn, ChevronDown, Clock3, Download, Folder, Hash,
  House, Layers, ListFilter, LockKeyhole, Mic, PanelLeft, PanelRight, PanelsTopLeft, Plus, Search,
  Settings, Sparkles, Upload, UserRound, UserRoundPlus, UsersRound, Video, X, Zap,
} from "lucide-react";
import { DURATIONS, EMPTY_FILTERS, LIBRARY_VIEWS, SOURCES, VISIBILITIES } from "./notebook-data";
import type { Channel, Filters, NotebookMeeting, View } from "./notebook-data";
import styles from "./notebook.module.css";
import sidebar from "./sidebar.module.css";
import ThemeSwitch from "../workspace-theme";

const icons = { mine: Hash, all: PanelsTopLeft, voice: Bot, uploads: Upload };

export function WorkspaceRail({ assistant, chooseVoice, info }: {
  assistant: () => void;
  chooseVoice: () => void;
  info: (title: string, message: string) => void;
}) {
  return (
    <aside className={sidebar.rail} aria-label="Workspace navigation">
      <Link href="/home" className={sidebar.profile} aria-label="Meetly workspace" title="Meetly workspace">S</Link>
      <nav className={sidebar.railGroup} aria-label="Workspace">
        <Link href="/home" aria-label="Home" title="Home"><House /></Link>
        <Link href="/meetings" aria-current="page" aria-label="Meetings" title="Meetings"><Video /></Link>
        <Link href="/home/meeting-prep?schedule=1" aria-label="Scheduler" title="Scheduler"><CalendarPlus /></Link>
        <button onClick={assistant} aria-label="Ask Pip" title="Ask Pip"><Sparkles /></button>
      </nav>
      <nav className={sidebar.railGroup} aria-label="Workspace tools">
        <button aria-label="Analytics" title="Analytics"
          onClick={() => info("Workspace analytics", "Workspace-wide analytics are coming soon.")}><ChartNoAxesColumn /></button>
        <button aria-label="Voice agents" title="Voice agents" onClick={chooseVoice}><Bot /></button>
      </nav>
      <nav className={sidebar.railGroup} aria-label="Integrations">
        <button className={sidebar.integrations} aria-label="Integrations" title="Integrations"
          onClick={() => info("Integrations", "Calendar and conferencing integrations are coming soon.")}><Zap /></button>
      </nav>
      <nav className={sidebar.railEnd} aria-label="Account tools">
        <ThemeSwitch />
        <button aria-label="Invite teammates" title="Invite teammates"
          onClick={() => info("Invite teammates", "Team invitations are coming soon.")}><UserRoundPlus /></button>
        <button aria-label="Desktop app" title="Desktop app"
          onClick={() => info("Desktop app", "Meetly is currently available in your browser.")}><Download /></button>
        <button aria-label="Connectors" title="Connectors"
          onClick={() => info("Connectors", "Email and messaging connectors are coming soon.")}><Layers /></button>
        <button aria-label="Workspace settings" title="Workspace settings"
          onClick={() => info("Workspace settings", "Open Home to manage meeting and capture preferences.")}><Settings /></button>
      </nav>
    </aside>
  );
}

type SidebarProps = {
  channels: Channel[];
  view: View;
  choose: (view: View) => void;
  addChannel: () => void;
  close: () => void;
  expanded: boolean;
};

export function Channels({ channels, view, choose, addChannel, close, expanded }: SidebarProps) {
  const [search, setSearch] = useState("");
  const visible = channels.filter(channel => channel.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <aside className={sidebar.channels} id="meeting-channels" data-expanded={expanded} aria-label="Meeting channels">
      <div className={sidebar.searchBar}>
        <label className={sidebar.search}><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search channels" aria-label="Search channels" /></label>
        <button className={styles.channelClose} onClick={close} aria-label="Close channels"><X size={18} /></button>
      </div>
      <nav className={sidebar.views} aria-label="Library views">
        {LIBRARY_VIEWS.map(({ id, label }) => {
          const Icon = icons[id];
          return <button className={sidebar.row} key={id} aria-pressed={id === view} onClick={() => choose(id)}>
            <Icon size={16} /><span>{label}</span>{id === "uploads" && <small className={sidebar.badge} aria-hidden="true">NEW</small>}
          </button>;
        })}
      </nav>
      <section className={sidebar.channelList} aria-labelledby="all-channels">
        <h2 id="all-channels">All channels</h2>
        {channels.length ? (
          <nav className={sidebar.personal} aria-label="Personal channels">
            {visible.map(channel => {
              const id = `channel:${channel.name}` as const;
              return <button className={sidebar.row} key={channel.name} aria-pressed={id === view} onClick={() => choose(id)}><Folder size={16} /><span>{channel.name}</span></button>;
            })}
            {!visible.length && <p className={sidebar.channelEmpty}>No matching channels.</p>}
          </nav>
        ) : <div className={sidebar.channelEmpty}><Hash size={22} /><p>Create channels to organize your conversations</p></div>}
        <button className={sidebar.add} onClick={addChannel}><Plus size={17} /> Channel</button>
      </section>
    </aside>
  );
}

type HeaderProps = {
  showChannels: () => void;
  channelsOpen: boolean;
  search: () => void;
  assistant: () => void;
  addMeeting: () => void;
  info: (title: string, text: string) => void;
  latest?: NotebookMeeting;
};

export function NotebookHeader({ showChannels, channelsOpen, search, assistant, addMeeting, info, latest }: HeaderProps) {
  const capture = useRef<HTMLDetailsElement>(null);
  const captureAction = (action: () => void) => {
    if (capture.current) capture.current.open = false;
    action();
  };
  return (
    <header className={styles.header}>
      <div className={styles.title}>
        <button className={styles.channelToggle} onClick={showChannels} aria-label="Meeting channels" aria-expanded={channelsOpen} aria-controls="meeting-channels"><PanelLeft size={18} /></button>
        <h1>Meetings</h1>
      </div>
      <div className={styles.headerActions}>
        <button className={styles.icon} onClick={search} aria-label="Find a meeting" title="Find a meeting"><Search size={19} /></button>
        <button className={styles.icon} onClick={assistant} aria-label="Toggle Ask Pip panel" title="Toggle Ask Pip panel"><PanelRight size={19} /></button>
        <span className={styles.headerDivider} aria-hidden="true" />
        <button className={styles.icon} onClick={() => info("Meeting activity", latest ? `Your latest meeting is “${latest.title}”.` : "New meetings will appear here when you add them.")} aria-label="Notifications" title="Notifications"><Bell size={19} /></button>
        <details className={styles.capture} ref={capture}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
          onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.open = false; event.currentTarget.querySelector("summary")?.focus(); } }}>
          <summary className={styles.primary} aria-label="Capture meeting options"><Video size={17} /> <span>Capture</span><ChevronDown size={14} /></summary>
          <div className={styles.captureMenu}>
            <button onClick={() => captureAction(addMeeting)}><Plus size={17} /> Add meeting</button>
            <button onClick={() => captureAction(() => info("Upload recording", "Audio transcription is planned. Use Add meeting to save notes or a summary from a completed call."))}><Upload size={17} /> Upload recording</button>
            <button onClick={() => captureAction(() => info("Live capture", "Live capture and calendar scheduling are planned for integrations."))}><CalendarDays size={17} /> Live capture</button>
          </div>
        </details>
      </div>
    </header>
  );
}

const categories = [
  { key: "host", label: "Hosted by", icon: UserRound },
  { key: "participant", label: "Participants", icon: UsersRound },
  { key: "date", label: "Date range", icon: CalendarDays },
  { key: "duration", label: "Duration", icon: Clock3 },
  { key: "source", label: "Captured from", icon: Mic },
  { key: "privacy", label: "Privacy", icon: LockKeyhole },
] as const;
type Category = (typeof categories)[number]["key"];

type FiltersProps = {
  meetings: NotebookMeeting[];
  filters: Filters;
  setFilters: (filters: Filters) => void;
  open: boolean;
  toggle: () => void;
};

export function FilterMenu({ meetings, filters, setFilters, open, toggle }: FiltersProps) {
  const [category, setCategory] = useState<Category>("host");
  const [query, setQuery] = useState("");
  const count = Object.values(filters).filter(Boolean).length;
  const names = (items: (string | null | undefined)[]) => Array.from(new Set(items.filter((n): n is string => !!n))).sort().map(name => [name, name]);
  const options = {
    host: names(meetings.map(meeting => meeting.host_name)),
    participant: names(meetings.flatMap(meeting => meeting.participants.map(person => person.name))),
    duration: Object.entries(DURATIONS),
    source: Object.entries(SOURCES),
    privacy: Object.entries(VISIBILITIES),
  };
  const choices = category === "date" ? [] : options[category].filter(([, label]) => label.toLowerCase().includes(query.toLowerCase().trim()));
  return (
    <div className={styles.filterAnchor} data-filter-root>
      <button className={styles.secondary} aria-expanded={open} aria-controls="notebook-filters" onClick={toggle}><ListFilter size={17} /> Filters{count > 0 && <span className={styles.filterCount}>{count}</span>}</button>
      {open && <div className={styles.filters} id="notebook-filters" role="region" aria-label="Meeting filters">
        <div className={styles.filterCategories}>
          <div role="group" aria-label="Filter category">
            {categories.map(({ key, label, icon: Icon }) => <button key={key} aria-pressed={category === key}
              onClick={() => { setCategory(key); setQuery(""); }}><Icon size={16} />{label}</button>)}
          </div>
          <button className={styles.clearFilters} onClick={() => setFilters(EMPTY_FILTERS)} disabled={!count}>Clear all filters</button>
        </div>
        <div className={styles.filterValues}>
          {category === "date" ? <div className={styles.dateRange}>
            <label>From<input type="date" max={filters.end || undefined} value={filters.start} onChange={event => setFilters({ ...filters, start: event.target.value })} /></label>
            <label>To<input type="date" min={filters.start || undefined} value={filters.end} onChange={event => setFilters({ ...filters, end: event.target.value })} /></label>
          </div> : <>
            {(category === "host" || category === "participant") && <div className={styles.filterSearch}>
              <label className={styles.searchField}><Search size={16} /><input
                placeholder={category === "host" ? "Search host" : "Search participants"}
                aria-label={category === "host" ? "Search host" : "Search participants"}
                value={query} onChange={event => setQuery(event.target.value)} /></label>
              <button className={styles.clearFilters} disabled={!filters[category]}
                onClick={() => setFilters({ ...filters, [category]: "" })}>Clear</button>
            </div>}
            {choices.map(([value, label]) => <label className={styles.filterChoice} key={value}>
              <span>{label}</span><input type="checkbox" checked={filters[category] === value}
                onChange={event => setFilters({ ...filters, [category]: event.target.checked ? value : "" })} />
            </label>)}
            {!choices.length && <p>No matches.</p>}
          </>}
        </div>
      </div>}
    </div>
  );
}
