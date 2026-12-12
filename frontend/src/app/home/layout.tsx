import type { ReactNode } from "react";
import AssistantShell from "./home-shell";

export default function HomeLayout({ children }: { children: ReactNode }) {
  return <AssistantShell>{children}</AssistantShell>;
}
