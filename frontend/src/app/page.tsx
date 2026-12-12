import Link from "next/link";
import { ArrowRight, AudioLines, CheckCheck, FileText, MessagesSquare } from "lucide-react";
import { LandingHeader, SampleRecap } from "./landing-interactions";
import s from "./landing.module.css";

export const metadata = {
  title: "Meetly | Your meeting teammate",
  description: "Meet Pip and explore a sample meeting, from the first conversation to the next steps.",
};

const useCases = [
  { icon: MessagesSquare, title: "Product teams", text: "Revisit the trade-offs behind a design decision before the next review." },
  { icon: FileText, title: "Customer teams", text: "Find the request a customer made and carry their own words into the follow-up." },
  { icon: CheckCheck, title: "Team leads", text: "See who took each action and what the team agreed to deliver." },
];

const questions = [
  ["What can I try in the demo?", "Switch between the summary, speaker-labelled transcript and action items from a sample product review."],
  ["Do I need an account?", "Open the workspace to browse the meeting library as the default demo user."],
  ["Where does the meeting content come from?", "The demo uses prepared meeting records. You can explore the notes without connecting a calendar or recording a call."],
];

export default function Home() {
  return (
    <div className={s.page} id="top">
      <LandingHeader />
      <main>
        <section className={s.hero} aria-labelledby="hero-title">
          <div className={s.sky} aria-hidden="true" />
          <div className={s.heroContent}>
            <h1 id="hero-title">
              <span className={s.greeting}>Meet Pip <img src="/landing/pip.jpg" width="72" height="52" alt="" /></span>
              <span className={s.srOnly}>Your AI teammate for meetings, decisions and tasks.</span>
              <span className={s.tagline} aria-hidden="true">Your AI Teammate For{" "}
                <span className={s.words}><span>Meetings</span><span>Decisions</span><span>Tasks</span></span>
              </span>
            </h1>
            <div className={s.actions}>
              <Link className={s.primary} href="/meetings">Open workspace <ArrowRight size={18} /></Link>
              <a className={s.secondary} href="#product">Explore demo</a>
            </div>
            <div className={s.frame}>
              <img className={s.scene} src="/landing/night-studio.jpg" alt="Pip waving in a violet valley surrounded by floating meeting tools." width="1536" height="864" fetchPriority="high" />
            </div>
            <div className={s.workflow}>
              <p>Inside a meeting recap</p>
              <div><span><AudioLines /> Transcript</span><span><FileText /> Summary</span><span><CheckCheck /> Action items</span></div>
            </div>
          </div>
        </section>
        <section className={s.product} id="product" aria-labelledby="product-title">
          <h2 id="product-title">Pick up where the meeting ended.</h2>
          <p>See how a product review becomes a recap you can act on.</p>
          <SampleRecap />
        </section>
        <section className={s.solutions} id="solutions" aria-labelledby="solutions-title">
          <h2 id="solutions-title">One teammate. Many roles.</h2>
          <div className={s.cards}>{useCases.map(({ icon: Icon, title, text }) => (
            <article key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>
          ))}</div>
        </section>
        <section className={s.faq} id="resources" aria-labelledby="faq-title">
          <h2 id="faq-title">Frequently asked questions</h2>
          {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>
      </main>
      <footer className={s.footer}><a href="#top" className={s.brand}><AudioLines /> Meetly</a><Link href="/meetings">Open workspace <ArrowRight size={16} /></Link></footer>
    </div>
  );
}
