import React from "react";
import { useCodexSelection } from "./useCodexSelection";
import { useChapterEditor } from "./useChapterEditor";
import { useEditorRightPanelState } from "./useEditorRightPanelState";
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
  const isCodexOpen = codex.isOpen;

  const { restore: restoreSelection, captureAnchor } = useCodexSelection(ed.contentRef, chapterId, {
    profileId: ed.book?.profile_id ?? null,
    bookId,
    contentRevision: ed.chapter?.content_revision ?? 0,
    viewMode: ed.viewMode,
  });

  const rightPanel = useEditorRightPanelState({
    chapterId,
    isOpen: ed.isDrawerOpen,
    setIsOpen: ed.setIsDrawerOpen,
    restoreSelection,
  });

  const isReviewOpen = rightPanel.isOpen && rightPanel.activeTab === "review";
  const isVersionOpen = rightPanel.isOpen && rightPanel.activeTab === "versions";
  const returning = React.useRef(false);
  const onOpenCodexRef = React.useRef(() => rightPanel.setLastOpenedSide("left"));
  React.useEffect(() => {
    onOpenCodexRef.current = () => rightPanel.setLastOpenedSide("left");
  });

  React.useLayoutEffect(() => {
    if (!codex.isOpen && returning.current) restoreSelection();
    returning.current = false;
  }, [codex.isOpen, restoreSelection]);

  React.useEffect(() => {
    codex.registerEditorCallbacks(
      () => onOpenCodexRef.current(),
      () => { returning.current = true; },
    );
    codex.registerEditorSession(captureAnchor, ed.saveNow);
    return () => {
      codex.registerEditorCallbacks(null, null);
      codex.registerEditorSession(null, null);
    };
  });

  const setIsReviewOpen = () => rightPanel.toggleExternalTab("review");
  const setIsVersionOpen = () => rightPanel.toggleExternalTab("versions");
  const setIsCodexOpen = (open: boolean) => {
    if (open) {
      rightPanel.setLastOpenedSide("left");
      codex.openPanel();
    } else {
      returning.current = isCodexOpen;
      codex.closePanel();
    }
  };

  React.useEffect(() => {
    if (ed.lastSavedAt && ver.trackChanges) void ver.refreshVersions();
  }, [ed.lastSavedAt, ver.trackChanges, ver.refreshVersions]);

  React.useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("#contextual-codex-panel, input, textarea, select")) return;
      if (matchesShortcut(e, ed.preferences.shortcuts.focusMode)) {
        e.preventDefault();
        ed.setIsFocusMode((prev) => !prev);
      } else if (matchesShortcut(e, ed.preferences.shortcuts.versionsDrawer)) {
        e.preventDefault();
        rightPanel.toggleExternalTab("versions");
      } else if (matchesShortcut(e, ed.preferences.shortcuts.reviewDrawer)) {
        e.preventDefault();
        rightPanel.toggleExternalTab("review");
      } else if (matchesShortcut(e, ed.preferences.shortcuts.newChapter)) {
        e.preventDefault();
        ed.setIsNewChapterModalOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [ed.preferences.shortcuts, ed.setIsFocusMode, ed.setIsNewChapterModalOpen, rightPanel]);

  const standardIndex = ed.chapters
    .slice(0, ed.currentIndex)
    .filter((c) => (c.chapter_type || "standard") === "standard").length;
  const headingNumber = formatChapterHeadingLabel(ed.chapter || { chapter_type: "standard" }, standardIndex);

  return {
    ed, rev, ver, rightPanel,
    isReviewOpen, setIsReviewOpen,
    isVersionOpen, setIsVersionOpen,
    isCodexOpen, setIsCodexOpen,
    headingNumber,
  };
}
