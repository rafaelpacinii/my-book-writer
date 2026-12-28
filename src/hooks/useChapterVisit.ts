import { useLayoutEffect } from "react";
import { recordBookWritingResume } from "@/lib/api/codex";

export const chapterVisits = new Map<string, { chapter: string; offset: number }>();

export function useChapterVisit(book: string, chapter: string, ready: boolean, mode: string, profileId?: string | null) {
  useLayoutEffect(() => {
    if (!ready) return;
    const pane = document.querySelector<HTMLElement>('[aria-label="Área de escrita"]');
    if (!pane) return;
    const visit = chapterVisits.get(book);
    const offset = visit?.chapter === chapter ? visit.offset : 0;
    chapterVisits.set(book, { chapter, offset });
    const persist = (scrollOffset: number) => {
      if (!profileId) return;
      void recordBookWritingResume({
        profile_id: profileId,
        book_id: book,
        chapter_id: chapter,
        scroll_offset: Math.max(0, Math.round(scrollOffset)),
        view_mode: mode === "paged" ? "paged" : "continuous",
      }).catch(() => { /* offline/archived safe */ });
    };
    persist(offset);
    const restore = () => {
      if (pane.scrollHeight >= pane.clientHeight + offset) {
        pane.scrollTop = offset;
        observer.disconnect();
      }
    };
    const observer = new MutationObserver(restore);
    observer.observe(pane, { subtree: true, childList: true });
    const frame = requestAnimationFrame(restore);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      const top = pane.scrollTop;
      chapterVisits.set(book, { chapter, offset: top });
      persist(top);
    };
  }, [book, chapter, ready, mode, profileId]);
}
