export type Meeting = {
  id: number;
  title: string;
  host_name?: string;
  meeting_date: string;
  duration_seconds: number;
  summary: string;
  participants: { id: number; name: string }[];
};

export type Panel =
  | { kind: "search" | "notifications" | "invite" | "settings" | "analytics" }
  | { kind: "meeting"; meeting: Meeting }
  | { kind: "preview"; title: string; description: string };

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

const meetingDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const meetingTime = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });

export function meetingDay(value: string) {
  return meetingDate.format(new Date(value));
}

export function meetingStamp(value: string) {
  return `${meetingDay(value)} · ${meetingTime.format(new Date(value))}`;
}

export function findMeetings<T extends Meeting>(meetings: T[], query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return meetings.filter(({ title, summary, participants }) => {
    const searchable = [title, summary, ...participants.map(person => person.name)].join(" ").toLowerCase();
    return words.every(word => searchable.includes(word));
  });
}

export function askMeetings<T extends Meeting>(meetings: T[], question: string) {
  const filler = /\b(about|are|at|can|decide|decided|did|discuss|discussed|do|for|from|happen|happened|highlights?|in|is|latest|me|meetings?|of|on|please|recap|said|say|show|summarize|summaries|summary|tell|the|this|to|was|we|were|what|when|which|who|with)\b/g;
  const keywords = question.toLowerCase().replace(filler, " ").replace(/[?!.,:;]+/g, " ").trim();
  return (keywords ? findMeetings(meetings, keywords) : meetings).filter(meeting => meeting.summary.trim()).slice(0, 3);
}
