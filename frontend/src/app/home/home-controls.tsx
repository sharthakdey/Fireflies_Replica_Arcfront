import Link from "next/link";
import type { ReactNode } from "react";
import {
  AudioLines, Bell, Bot, CalendarDays, ChartNoAxesColumn, ChevronDown, House, ListTodo,
  Mic, Plug, Plus, Search, Settings2, Sparkles, Upload, UserRoundPlus, Video,
} from "lucide-react";
import type { Activity, Panel } from "./home-data";
import styles from "./home.module.css";

type Controls = {
  open: (panel: Panel) => void;
  showActivity: (activity: Activity) => void;
};

export const taskPreview = { kind: "preview", title: "Tasks", description: "Task tracking is coming in the meeting detail milestone. You can review follow-ups in saved summaries today." } satisfies Panel;

const previews = {
  assistants: { kind: "preview", title: "Assistants", description: "Email and Slack assistants are coming soon. Ask Pip can already search the meeting notes in this workspace." },
  voice: { kind: "preview", title: "Voice agents", description: "Voice agents are coming soon for live calls." },
  integrations: { kind: "preview", title: "Integrations", description: "Calendar and collaboration integrations are coming soon. You can browse the seeded meeting library today." },
  transcript: { kind: "preview", title: "Import transcript", description: "Transcript import is coming in the meeting management milestone. The library includes sample meetings to explore." },
  live: { kind: "preview", title: "Add to live meeting", description: "Live capture is coming soon. This workspace demonstrates the workflows after a meeting ends." },
  recording: { kind: "preview", title: "Start recording", description: "In-browser recording is coming soon. Saved recaps are available in the meeting library." },
} satisfies Record<string, Panel>;

function Popover({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
  return (
    <details
      className={styles.popover}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary aria-label={label} title={label}>{trigger}</summary>
      <div className={styles.popoverBody} onClick={event => {
        if (event.target instanceof Element && event.target.closest("button, a")) {
          event.currentTarget.closest("details")!.open = false;
        }
      }}>{children}</div>
    </details>
  );
}

export function HomeSidebar({ open, showActivity }: Controls) {
  return (
    <aside className={styles.sidebar}>
      <Popover label="Workspace menu" trigger={
        <><span className={styles.brandMark}><AudioLines size={19} /></span><strong>Meetly</strong><ChevronDown size={15} /></>
      }>
        <div className={styles.account}><strong>Sharthak’s workspace</strong><small>Personal demo workspace</small></div>
        <button onClick={() => open({ kind: "settings" })}><Settings2 size={16} /> Workspace settings</button>
        <Link href="/"><House size={16} /> Back to landing page</Link>
      </Popover>
      <nav className={styles.nav} aria-label="Workspace navigation">
        <div>
          <Link href="/home" aria-current="page" aria-label="Home" title="Home"><House /><span>Home</span></Link>
          <button onClick={() => open({ kind: "ask", question: "" })} aria-label="Ask Pip" title="Ask Pip"><Sparkles /><span>Ask Pip</span></button>
          <button onClick={() => open(previews.assistants)} aria-label="Assistants" title="Assistants"><Bot /><span>Assistants</span></button>
        </div>
        <div>
          <Link href="/meetings" aria-label="Meetings" title="Meetings"><Video /><span>Meetings</span></Link>
          <button onClick={() => open(taskPreview)} aria-label="Tasks" title="Tasks"><ListTodo /><span>Tasks</span></button>
          <button onClick={() => showActivity("AI Feed")} aria-label="AI Skills" title="AI Skills"><AudioLines /><span>AI Skills</span></button>
        </div>
        <div>
          <button onClick={() => open({ kind: "analytics" })} aria-label="Analytics" title="Analytics"><ChartNoAxesColumn /><span>Analytics</span></button>
          <button onClick={() => open(previews.voice)} aria-label="Voice agents" title="Voice agents"><Mic /><span>Voice agents</span></button>
        </div>
      </nav>
      <nav className={styles.navBottom} aria-label="Workspace preferences">
        <button onClick={() => open(previews.integrations)} aria-label="Integrations" title="Integrations"><Plug /><span>Integrations</span></button>
        <button onClick={() => open({ kind: "settings" })} aria-label="Settings" title="Settings"><Settings2 /><span>Settings</span></button>
      </nav>
    </aside>
  );
}

export function HomeToolbar({ open, showActivity, hasUpdates }: Controls & { hasUpdates: boolean }) {
  return (
    <header className={styles.toolbar}>
      <span className={styles.breadcrumb}>Home</span>
      <button className={styles.searchButton} onClick={() => open({ kind: "search" })} aria-label="Search meetings">
        <Search size={17} /><span>Search by title or keyword</span><kbd>Ctrl K</kbd>
      </button>
      <div className={styles.tools}>
        <button className={styles.invite} onClick={() => open({ kind: "invite" })} aria-label="Invite teammates" title="Invite teammates"><UserRoundPlus size={17} /><span>Invite</span></button>
        <button className={styles.bell} onClick={() => open({ kind: "notifications" })} aria-label="Notifications" title="Notifications">
          <Bell size={19} />{hasUpdates && <i aria-hidden="true" />}
        </button>
        <Popover label="Capture" trigger={<><Video size={17} /><span>Capture</span><ChevronDown size={14} /></>}>
          <Link href="/meetings?add=1"><Plus size={16} /> Add meeting</Link>
          <button onClick={() => open(previews.transcript)}><Upload size={16} /> Import transcript</button>
          <button onClick={() => showActivity("Upcoming")}><CalendarDays size={16} /> Schedule meeting</button>
          <button onClick={() => open(previews.live)}><Video size={16} /> Add to live meeting</button>
          <button onClick={() => open(previews.recording)}><Mic size={16} /> Start recording</button>
        </Popover>
      </div>
    </header>
  );
}

export function QuickStart({ open, showActivity }: Controls) {
  return (
    <>
      <section className={styles.welcome}>
        <div><h1>Welcome to Meetly, Sharthak.</h1><p>Start with a sample recap to see how meeting notes are organized.</p><Link href="/#product">Explore sample recap</Link></div>
        <img src="/landing/night-studio.jpg" alt="" width={1672} height={941} />
      </section>
      <section className={styles.quickStart} aria-labelledby="quick-start-title">
        <h2 id="quick-start-title">Quick start</h2>
        <div>
          <button onClick={() => showActivity("Upcoming")}><CalendarDays />Schedule meeting</button>
          <button onClick={() => open(previews.transcript)}><Upload />Import transcript</button>
          <button onClick={() => open(previews.live)}><Video />Capture meeting</button>
        </div>
      </section>
    </>
  );
}
