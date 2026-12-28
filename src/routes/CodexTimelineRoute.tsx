import { useSearchParams } from "react-router";
import { Main as TimelineMain } from "@/components/codex/timeline/Main";

export function CodexTimelineRoute() {
  const [params] = useSearchParams();
  return <TimelineMain key={params.toString()} bookId={params.get("bookId")} seriesId={params.get("seriesId")} universeId={params.get("universeId")} />;
}
