import Notebook from "./notebook";

export const metadata = { title: "Meetings | Meetly" };

export default function MeetingsPage({ searchParams }: { searchParams: { search?: string; add?: string; view?: string } }) {
  return <Notebook initialSearch={typeof searchParams.search === "string" ? searchParams.search : ""} addOnOpen={searchParams.add === "1"} initialShared={searchParams.view === "mine-shared"} />;
}
