export type Participant = {
  id: number;
  name: string;
  email?: string | null;
};

export type TranscriptLine = {
  id: number;
  speaker_name: string;
  text: string;
  start_seconds: number;
  end_seconds: number;
};

export type ActionItem = {
  id: number;
  text: string;
  assignee: string | null;
  completed: boolean;
};

export type Topic = {
  id: number;
  title: string;
  start_seconds: number;
};

export type Meeting = {
  id: number;
  title: string;
  meeting_date: string;
  duration_seconds: number;
  summary: string;
  overview: string;
  audio_url: string | null;
  participants: Participant[];
};

export type MeetingDetail = Meeting & {
  transcript_lines: TranscriptLine[];
  action_items: ActionItem[];
  topics: Topic[];
};

export type Stats = {
  total_meetings: number;
  total_duration_seconds: number;
  total_participants: number;
};
