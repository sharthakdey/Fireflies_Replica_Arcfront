"use client";
import { BarChart3, Clock, TrendingUp, Users } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

export default function AnalyticsPage() {
  return (
    <main className="fireflies-shell">
      <Sidebar />
      <section className="ff-main">
        <Topbar />
        <div className="ff-page">
          <div className="ff-page-header">
            <div>
              <div className="ff-breadcrumb"><BarChart3 size={13} /><strong>Analytics</strong></div>
              <h1>Analytics</h1>
              <p>Track meeting trends, speaking time, and team engagement.</p>
            </div>
          </div>
          <div className="analytics-cards">
            {[
              { icon: <Clock size={20} />, label: "Total meeting time", value: "—" },
              { icon: <Users size={20} />, label: "Active participants", value: "—" },
              { icon: <TrendingUp size={20} />, label: "Meetings this month", value: "—" },
              { icon: <BarChart3 size={20} />, label: "Avg meeting length", value: "—" },
            ].map((card) => (
              <div key={card.label} className="analytics-card">
                <div className="analytics-card-icon">{card.icon}</div>
                <div className="analytics-card-value">{card.value}</div>
                <div className="analytics-card-label">{card.label}</div>
              </div>
            ))}
          </div>
          <div className="placeholder-banner">
            <BarChart3 size={32} />
            <strong>Analytics coming soon</strong>
            <p>Detailed charts for speaking time, meeting frequency, action item completion rates, and team trends will appear here.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
