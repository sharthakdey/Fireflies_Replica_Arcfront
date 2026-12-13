"use client";

import {
  ChevronDown, CircleHelp, FileAudio, Folder, Home, Inbox,
  LayoutGrid, MoreHorizontal, Plus, Settings2, Share2, Sparkles, Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar({ totalMeetings = 0 }: { totalMeetings?: number }) {
  const path = usePathname();
  const onMeetings = path.startsWith("/meetings");

  return (
    <aside className="ff-sidebar">
      {/* Brand */}
      <div className="ff-brand">
        <span className="ff-brand-mark"><Sparkles size={14} /></span>
        <span>meetly</span>
      </div>

      {/* Workspace switcher */}
      <button className="ff-workspace">
        <span className="ff-workspace-avatar">S</span>
        <span>
          <strong>Sharthak&apos;s workspace</strong>
          <small>Personal workspace</small>
        </span>
        <ChevronDown size={14} />
      </button>

      {/* Nav */}
      <nav className="ff-nav" aria-label="Workspace navigation">
        <Link className="ff-nav-item ff-home-link" href="/home" aria-label="Home" title="Home"><Home size={16} /><span>Home</span></Link>
        <Link className={`ff-nav-item${onMeetings ? " active" : ""}`} href="/meetings">
          <Inbox size={16} />Meetings
        </Link>
        <Link className="ff-nav-item" href="/askfred">
          <Sparkles size={16} />AskFred
        </Link>
        <Link className="ff-nav-item" href="/analytics">
          <LayoutGrid size={16} />Analytics
        </Link>

        <div className="ff-nav-heading">Meetings</div>
        <Link className={`ff-nav-item sub${onMeetings ? " active-sub" : ""}`} href="/meetings">
          <span className="ff-purple-dot" />
          My meetings <em>{totalMeetings}</em>
        </Link>
        <a className="ff-nav-item sub" href="#">
          <Users size={15} />All meetings
        </a>
        <a className="ff-nav-item sub" href="#">
          <Share2 size={15} />Shared with me
        </a>
        <a className="ff-nav-item sub" href="#">
          <FileAudio size={15} />Voice Agent meetings
        </a>

        <div className="ff-nav-heading ff-channel-heading">
          <span>Channels</span>
          <button aria-label="Add channel"><Plus size={13} /></button>
        </div>
        <a className="ff-nav-item sub channel" href="#">
          <Folder size={15} />Product team
        </a>
        <a className="ff-nav-item sub channel" href="#">
          <Folder size={15} />Customer calls
        </a>
        <a className="ff-nav-item sub channel" href="#">
          <Folder size={15} />Engineering
        </a>
      </nav>

      {/* Bottom */}
      <div className="ff-sidebar-bottom">
        <Link className="ff-nav-item" href="/settings">
          <Settings2 size={16} />Settings
        </Link>
        <a className="ff-nav-item" href="#">
          <CircleHelp size={16} />Help center
        </a>
        <div className="ff-user">
          <span>SD</span>
          <div>
            <strong>Sharthak Dey</strong>
            <small>Free plan</small>
          </div>
          <MoreHorizontal size={16} />
        </div>
      </div>
    </aside>
  );
}
