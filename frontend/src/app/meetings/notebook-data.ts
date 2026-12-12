import { findMeetings, meetingStamp } from "../home/home-data";
import type { Meeting } from "../home/home-data";

export const WORKSPACE_HOST = "Sharthak";
export const LIBRARY_VIEWS = [
  { id: "mine", label: "My Meetings" },
  { id: "all", label: "All Meetings" },
  { id: "voice", label: "Voice Agent Meetings" },
  { id: "uploads", label: "Uploads" },
] as const;
export const SOURCES = {
  sample: "Sample meeting", manual: "Added manually", upload: "Upload", voice_agent: "Voice agent",
} as const;
export const VISIBILITIES = { private: "Private", workspace: "Workspace" } as const;

export type NotebookMeeting = Meeting & {
  host_name: string;
  source: keyof typeof SOURCES;
  visibility: keyof typeof VISIBILITIES;
};
export type Channel = { name: string; meetingIds: number[] };
export type View = typeof LIBRARY_VIEWS[number]["id"] | `channel:${string}`;
export type Filters = { host: string; participant: string; start: string; end: string; duration: string; source: string; privacy: string };
export const EMPTY_FILTERS: Filters = { host: "", participant: "", start: "", end: "", duration: "", source: "", privacy: "" };
export const DURATIONS = { short: "Under 15 min", medium: "15–30 min", long: "Over 30 min" };

export function localDate(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}

export function defaultMeetingTime() {
  const now = new Date();
  return `${localDate(now)}T${now.toTimeString().slice(0, 5)}`;
}

export function meetingDetails(meeting: NotebookMeeting) {
  return `${meetingStamp(meeting.meeting_date)} · ${Math.round(meeting.duration_seconds / 60)} min · ${meeting.host_name}`;
}

export function datesGrouped(meetings: NotebookMeeting[]) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const format = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const groups = new Map<string, { label: string; meetings: NotebookMeeting[] }>();
  for (const meeting of meetings) {
    const date = new Date(meeting.meeting_date);
    const key = localDate(date);
    const label = key === localDate(today) ? "Today" : key === localDate(yesterday) ? "Yesterday" : format.format(date);
    if (!groups.has(key)) groups.set(key, { label, meetings: [] });
    groups.get(key)!.meetings.push(meeting);
  }
  return Array.from(groups.entries());
}

export function inView(meeting: NotebookMeeting, view: View, shared: boolean, channel?: Channel) {
  switch (view) {
    case "all": return true;
    case "mine": return shared
      ? meeting.host_name !== WORKSPACE_HOST && meeting.visibility === "workspace"
      : meeting.host_name === WORKSPACE_HOST;
    case "voice": return meeting.source === "voice_agent";
    case "uploads": return meeting.source === "upload";
    default: return channel?.meetingIds.includes(meeting.id) ?? false;
  }
}

export function filterMeetings(meetings: NotebookMeeting[], query: string, filters: Filters) {
  return findMeetings(meetings, query).filter(meeting => {
    const date = localDate(new Date(meeting.meeting_date));
    const seconds = meeting.duration_seconds;
    const duration = seconds < 900 ? "short" : seconds <= 1800 ? "medium" : "long";
    return (!filters.host || meeting.host_name === filters.host)
      && (!filters.participant || meeting.participants.some(person => person.name === filters.participant))
      && (!filters.start || date >= filters.start)
      && (!filters.end || date <= filters.end)
      && (!filters.duration || duration === filters.duration)
      && (!filters.source || meeting.source === filters.source)
      && (!filters.privacy || meeting.visibility === filters.privacy);
  });
}
