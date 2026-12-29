import { useCallback, useRef, useState } from "react";
import type { EditorPanelSide } from "@/utils/editorPanelsLayout";

export type EditorRightTab = "chapters" | "review" | "versions";

export function useEditorRightPanelState(options: {
  chapterId: string;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  restoreSelection: () => boolean;
}) {
  const { chapterId, isOpen, setIsOpen, restoreSelection } = options;
  const [activeTab, setActiveTab] = useState<EditorRightTab>("chapters");
  const [lastOpenedSide, setLastOpenedSide] = useState<EditorPanelSide>("right");
  const [snapshotDrafts, setSnapshotDrafts] = useState<Record<string, string>>({});
  const scrollByTabRef = useRef<Record<EditorRightTab, number>>({ chapters: 0, review: 0, versions: 0 });
  const triggerRef = useRef<HTMLElement | null>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);

  const captureTrigger = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && !active.closest("#editor-right-panel")) {
      triggerRef.current = active;
    }
  }, []);

  const focusFallbackAfterClose = useCallback(() => {
    if (restoreSelection()) return;
    requestAnimationFrame(() => {
      const target = triggerRef.current;
      if (target && target.isConnected && !target.closest("[inert]")) {
        target.focus();
        return;
      }
      if (expandButtonRef.current && expandButtonRef.current.isConnected) {
        expandButtonRef.current.focus();
        return;
      }
      document.getElementById("main-content")?.focus();
    });
  }, [restoreSelection]);

  const selectTab = useCallback((tab: EditorRightTab) => {
    setActiveTab(tab);
    if (!isOpen) {
      captureTrigger();
      setIsOpen(true);
    }
    setLastOpenedSide("right");
  }, [isOpen, setIsOpen, captureTrigger]);

  const toggleExternalTab = useCallback((tab: EditorRightTab) => {
    if (isOpen && activeTab === tab) {
      setIsOpen(false);
      focusFallbackAfterClose();
      return;
    }
    captureTrigger();
    setActiveTab(tab);
    setIsOpen(true);
    setLastOpenedSide("right");
  }, [isOpen, activeTab, setIsOpen, captureTrigger, focusFallbackAfterClose]);

  const openTab = useCallback((tab: EditorRightTab) => {
    if (!isOpen) captureTrigger();
    setActiveTab(tab);
    setIsOpen(true);
    setLastOpenedSide("right");
  }, [isOpen, setIsOpen, captureTrigger]);

  const closeRightPanel = useCallback(() => {
    setIsOpen(false);
    focusFallbackAfterClose();
  }, [setIsOpen, focusFallbackAfterClose]);

  const reopenLastView = useCallback(() => {
    captureTrigger();
    setIsOpen(true);
    setLastOpenedSide("right");
  }, [setIsOpen, captureTrigger]);

  const setSnapshotDraft = useCallback((value: string) => {
    setSnapshotDrafts((prev) => ({ ...prev, [chapterId]: value }));
  }, [chapterId]);

  const rememberScroll = useCallback((tab: EditorRightTab, scrollTop: number) => {
    scrollByTabRef.current[tab] = scrollTop;
  }, []);

  const getScroll = useCallback((tab: EditorRightTab) => scrollByTabRef.current[tab] ?? 0, []);

  return {
    isOpen,
    activeTab,
    lastOpenedSide,
    setLastOpenedSide,
    selectTab,
    openTab,
    toggleExternalTab,
    closeRightPanel,
    reopenLastView,
    snapshotDraft: snapshotDrafts[chapterId] ?? "",
    setSnapshotDraft,
    rememberScroll,
    getScroll,
    expandButtonRef,
  };
}

export type EditorRightPanelController = ReturnType<typeof useEditorRightPanelState>;
