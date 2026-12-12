import { MeetingPrep } from "../assistant-views";
export const metadata = { title: "Meeting Prep | Meetly" };
export default function Page({ searchParams }: { searchParams: { schedule?: string } }) {
  return <MeetingPrep openSchedule={searchParams.schedule === "1"} />;
}
