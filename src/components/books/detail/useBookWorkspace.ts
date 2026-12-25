import { useEffect, useState } from "react";
import type { ChapterSummary } from "@/types/chapter";

type Mode = "grid" | "board";
type Position = { id: string; index: number };
const views = new Map<string, Mode>();
const positions = new Map<string, Position>();

export function focusChapter(id?: string, selector = "a") {
  const target = id ? '[data-chapter-id="' + CSS.escape(id) + '"] ' + selector : "[data-new-chapter]";
  const item = document.querySelector<HTMLElement>(target);
  item?.focus({ preventScroll: true });
  item?.scrollIntoView({ block: "nearest" });
}

export function useBookWorkspace(bookId: string, chapters: ChapterSummary[], loaded: boolean, plotReady: boolean) {
  const [mode, setMode] = useState<Mode>(() => views.get(bookId) ?? "grid");
  const [returnTo, setReturnTo] = useState(() => positions.get(bookId));
  const viewMode = chapters.length ? mode : "grid";

  const ready = loaded && (viewMode === "grid" || plotReady);
  useEffect(() => {
    if (!ready || !returnTo) return;
    const chapter = chapters.find(c => c.id === returnTo.id) ?? chapters[Math.min(returnTo.index, chapters.length - 1)];
    const frame = requestAnimationFrame(() => {
      focusChapter(chapter?.id);
      setReturnTo(undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, returnTo, chapters]);

  function remember(id: string, index = chapters.findIndex(c => c.id === id)) {
    positions.set(bookId, { id, index });
  }

  function track(target: EventTarget) {
    const id = target instanceof Element ? target.closest<HTMLElement>("[data-chapter-id]")?.dataset.chapterId : null;
    if (id) remember(id);
  }

  function changeView(next: Mode) {
    views.set(bookId, next);
    setMode(next);
  }

  return { viewMode, changeView, track, remember };
}
