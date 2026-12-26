import { useLiveOrder } from "./useLiveOrder";
import type { ChapterSummary } from "@/types/chapter";

export function useChapterOrder(
  id: string,
  chapters: ChapterSummary[],
  layout: "grid" | "list",
  move: (source: number, target: number) => Promise<void | boolean>,
) {
  const ids = chapters.map(chapter => chapter.id);
  const order = useLiveOrder({
    id, ids, layout,
    commit: (next, intent) => move(ids.indexOf(intent.id), next.indexOf(intent.id)),
  });
  const byId = new Map(chapters.map(chapter => [chapter.id, chapter]));
  return { ...order, chapters: order.ids.map(id => byId.get(id)!) };
}
