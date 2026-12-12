"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, AudioLines, Menu, X } from "lucide-react";
import s from "./landing.module.css";

const sections = [["Product", "#product"], ["Solutions", "#solutions"], ["Resources", "#resources"]];

export function LandingHeader() {
  const [announcement, setAnnouncement] = useState(true);
  const [menu, setMenu] = useState(false);
  return (
    <header className={s.header}>
      {announcement && <div className={s.notice}>
        <span className={s.new}>New</span><span>Meet Pip, your meeting teammate. <a href="#product">Try the demo →</a></span>
        <button aria-label="Dismiss announcement" onClick={() => setAnnouncement(false)}><X size={16} /></button>
      </div>}
      <nav className={s.nav} aria-label="Main navigation">
        <a className={s.brand} href="#top"><AudioLines aria-hidden="true" /> Meetly</a>
        <div className={s.links} id="landing-menu" data-open={menu}>
          {sections.map(([label, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
        </div>
        <div className={s.navActions}><a href="#product">Explore demo</a><Link href="/meetings">Get started <ArrowRight size={15} /></Link></div>
        <button className={s.menuButton} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="landing-menu" onClick={() => setMenu(!menu)}>
          {menu ? <X /> : <Menu />}
        </button>
      </nav>
    </header>
  );
}

const views = ["Summary", "Transcript", "Action items"] as const;
type View = typeof views[number];
const recap: Record<View, [string, string][]> = {
  Summary: [["Decision", "Launch the shorter signup flow to a small pilot group on Tuesday."], ["Open question", "Which signup step causes the most drop-off? The pilot will measure each step separately."]],
  Transcript: [["00:12 · Mina", "Can we try the shorter signup flow with a small group first?"], ["00:31 · Ravi", "Tuesday works. I’ll add tracking at each step before then."], ["00:47 · Mina", "Great. I’ll send the invite to the pilot group."]],
  "Action items": [["Ravi", "Add step-by-step tracking before Tuesday’s pilot."], ["Mina", "Send the pilot invite to the first group of customers."]],
};

export function SampleRecap() {
  const [view, setView] = useState<View>("Summary");
  return (
    <article className={s.recap} aria-label="Sample meeting">
      <header><span className={s.meetingIcon}><AudioLines /></span><div><small>Sample meeting</small><h3>Product review</h3></div></header>
      <div className={s.switcher} role="group" aria-label="Recap view">{views.map(name =>
        <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}
      </div>
      <dl aria-live="polite">{recap[view].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </article>
  );
}
