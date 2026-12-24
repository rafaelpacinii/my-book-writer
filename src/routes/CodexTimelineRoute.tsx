import { useSearchParams } from "react-router";
import { Main as TimelineMain } from "@/components/codex/timeline/Main";

export function CodexTimelineRoute() {
  const [params] = useSearchParams();
  return <TimelineMain bookId={params.get("bookId")} universeId={params.get("universeId")} />;
}
