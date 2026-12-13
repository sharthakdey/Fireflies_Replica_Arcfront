"use client";
import { Bell, CreditCard, Lock, Settings2, Sliders, Users } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const SETTING_SECTIONS = [
  {
    icon: <Sliders size={15} />,
    title: "General",
    desc: "Workspace name, timezone, language preferences.",
  },
  {
    icon: <Users size={15} />,
    title: "Teammates",
    desc: "Invite people to your workspace and manage roles.",
  },
  {
    icon: <Bell size={15} />,
    title: "Notifications",
    desc: "Choose when and how Meetly notifies you.",
  },
  {
    icon: <Lock size={15} />,
    title: "Privacy & Security",
    desc: "Data retention, permissions, and 2FA settings.",
  },
  {
    icon: <CreditCard size={15} />,
    title: "Billing & Plan",
    desc: "Manage your subscription and payment details.",
  },
];

export default function SettingsPage() {
  return (
    <main className="fireflies-shell">
      <Sidebar />
      <section className="ff-main">
        <Topbar />
        <div className="ff-page">
          <div className="ff-page-header">
            <div>
              <div className="ff-breadcrumb">
                <Settings2 size={13} /><strong>Settings</strong>
              </div>
              <h1>Settings</h1>
              <p>Manage your workspace, account, and preferences.</p>
            </div>
          </div>

          <div className="settings-grid">
            {SETTING_SECTIONS.map((s) => (
              <div key={s.title} className="settings-card">
                <div className="settings-card-icon">{s.icon}</div>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.desc}</p>
                </div>
                <span className="settings-soon">Coming soon</span>
              </div>
            ))}
          </div>

          <div className="placeholder-banner">
            <Settings2 size={32} />
            <strong>Settings</strong>
            <p>Full settings management — workspace configuration, integrations, billing, and security controls — are coming soon.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
