import { useCodexSelection } from "./useCodexSelection";
import React, { useState } from "react";
import { useChapterEditor } from "./useChapterEditor";
import { useReview } from "@/hooks/useReview";
import { useChapterVersions } from "@/hooks/useChapterVersions";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { formatChapterHeadingLabel } from "@/utils/chapterType";
import { matchesShortcut } from "@/utils/keyboardShortcuts";
import type { MainEditorState } from "./mainTypes";

export function useMainEditorState(bookId: string, chapterId: string): MainEditorState {
  const ed = useChapterEditor(bookId, chapterId);
  const rev = useReview(chapterId, ed.chapter?.content_revision ?? 0, ed.saveNow,
    ed.saveStatus !== "saved", !ed.isLoading && ed.chapter?.id === chapterId);
  const ver = useChapterVersions(chapterId, ed.chapter?.track_changes_enabled ?? false);
  const codex = useCodexPanel();
  const [panel, setPanel] = useState<"review" | "versions" | null>(null);
  const isReviewOpen = panel === "review" && !codex.isOpen;
  const isVersionOpen = panel === "versions" && !codex.isOpen;
  const isCodexOpen = codex.isOpen;

  const { restore: restoreSelection, captureAnchor } = useCodexSelection(ed.contentRef, chapterId, {
    profileId: ed.book?.profile_id ?? null,
    bookId,
    contentRevision: ed.chapter?.content_revision ?? 0,
    viewMode: ed.viewMode,
  });
  const returning = React.useRef(false);

  React.useLayoutEffect(() => {
    if (!codex.isOpen && returning.current) restoreSelection();
    returning.current = false;
  }, [codex.isOpen, restoreSelection]);

  React.useEffect(() => {
    codex.registerEditorCallbacks(
      () => setPanel(null),
      () => { returning.current = true; },
    );
    codex.registerEditorSession(captureAnchor, ed.saveNow);
    return () => {
      codex.registerEditorCallbacks(null, null);
      codex.registerEditorSession(null, null);
    };
  });

  const setIsReviewOpen = (open: boolean) => {
    if (open) codex.closePanel();
    setPanel((current) => open ? "review" : current === "review" ? null : current);
  };
  const setIsVersionOpen = (open: boolean) => {
    if (open) codex.closePanel();
    setPanel((current) => open ? "versions" : current === "versions" ? null : current);
  };
  const setIsCodexOpen = (open: boolean) => {
    if (open) { setPanel(null); codex.openPanel(); }
    else { returning.current = isCodexOpen; codex.closePanel(); }
  };

  React.useEffect(() => {
    if (ed.lastSavedAt && ver.trackChanges) {
      void ver.refreshVersions();
    }
  }, [ed.lastSavedAt, ver.trackChanges, ver.refreshVersions]);

  React.useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("#contextual-codex-panel, input, textarea, select")) return;
      if (matchesShortcut(e, ed.preferences.shortcuts.focusMode)) {
        e.preventDefault();
        ed.setIsFocusMode((prev) => !prev);
      } else if (matchesShortcut(e, ed.preferences.shortcuts.versionsDrawer)) {
        e.preventDefault();
        codex.closePanel();
        setPanel((current) => current === "versions" ? null : "versions");
      } else if (matchesShortcut(e, ed.preferences.shortcuts.reviewDrawer)) {
        e.preventDefault();
        codex.closePanel();
        setPanel((current) => current === "review" ? null : "review");
      } else if (matchesShortcut(e, ed.preferences.shortcuts.newChapter)) {
        e.preventDefault();
        ed.setIsNewChapterModalOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [ed.preferences.shortcuts, ed.setIsFocusMode, ed.setIsNewChapterModalOpen, codex]);

  const standardIndex = ed.chapters
    .slice(0, ed.currentIndex)
    .filter((c) => (c.chapter_type || "standard") === "standard").length;
  const headingNumber = formatChapterHeadingLabel(ed.chapter || { chapter_type: "standard" }, standardIndex);

  return {
    ed, rev, ver,
    isReviewOpen, setIsReviewOpen,
    isVersionOpen, setIsVersionOpen,
    isCodexOpen, setIsCodexOpen,
    headingNumber,
  };
}

