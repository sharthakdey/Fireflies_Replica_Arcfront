import Notebook from "./notebook";

export const metadata = { title: "Meetings | Meetly" };

export default function MeetingsPage({ searchParams }: { searchParams: { search?: string; add?: string } }) {
  return <Notebook initialSearch={typeof searchParams.search === "string" ? searchParams.search : ""} addOnOpen={searchParams.add === "1"} />;
}
