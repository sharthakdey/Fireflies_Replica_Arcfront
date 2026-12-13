"use client";

import { Bell, Search, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Topbar() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (q?.trim()) router.push(`/meetings?search=${encodeURIComponent(q.trim())}`);
  }

  return (
    <header className="ff-topbar">
      <form className="ff-global-search" onSubmit={handleSearch}>
        <Search size={16} />
        <input
          aria-label="Global search"
          placeholder="Search meetings or ask Fred"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>
      <div className="ff-top-actions">
        <button className="ff-credit-button">
          <Sparkles size={14} />Get AI credits
        </button>
        <button className="ff-invite-button">
          <Users size={14} />Invite teammates
        </button>
        <button className="ff-bell" aria-label="Notifications">
          <Bell size={17} />
        </button>
        <button className="ff-user-avatar" aria-label="Profile">SD</button>
      </div>
    </header>
  );
}
