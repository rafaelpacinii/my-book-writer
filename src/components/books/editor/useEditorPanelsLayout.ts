import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useCodexOverlayMode } from "@/hooks/useCodexOverlayMode";

type RightPanelKind = "codex" | "review" | "versions" | null;
const SIDE_PANEL_WIDTH = 384;
const CHAPTER_OPEN_WIDTH = 244;
const CHAPTER_COLLAPSED_WIDTH = 48;

export function useEditorPanelsLayout(options: {
  rootRef: RefObject<HTMLDivElement | null>;
  isFocusMode: boolean;
  isDrawerOpen: boolean;
  isCodexOpen: boolean;
  isReviewOpen: boolean;
  isVersionOpen: boolean;
  codexWidth: number;
}) {
  const { rootRef, isFocusMode, isDrawerOpen, isCodexOpen, isReviewOpen, isVersionOpen, codexWidth } = options;
  const activeRight: RightPanelKind = isCodexOpen ? "codex" : isReviewOpen ? "review" : isVersionOpen ? "versions" : null;
  const prevRightRef = useRef<RightPanelKind>(activeRight);
  const [switchedFrom, setSwitchedFrom] = useState<RightPanelKind>(null);

  useLayoutEffect(() => {
    const prev = prevRightRef.current;
    prevRightRef.current = activeRight;
    if (prev && activeRight && prev !== activeRight) {
      setSwitchedFrom(prev);
    } else if (!activeRight || switchedFrom === activeRight) {
      setSwitchedFrom(null);
    }
  }, [activeRight, switchedFrom]);

  const leftReserved = isFocusMode ? 0 : (isDrawerOpen ? CHAPTER_OPEN_WIDTH : CHAPTER_COLLAPSED_WIDTH);
  const reviewActive = isReviewOpen && !isFocusMode;
  const versionActive = isVersionOpen && !isFocusMode;

  const codexOverlay = useCodexOverlayMode(rootRef, isCodexOpen, codexWidth, leftReserved);
  const reviewOverlay = useCodexOverlayMode(rootRef, reviewActive, SIDE_PANEL_WIDTH, leftReserved);
  const versionOverlay = useCodexOverlayMode(rootRef, versionActive, SIDE_PANEL_WIDTH, leftReserved);

  const isSurfaceInert = (isCodexOpen && codexOverlay)
    || (reviewActive && reviewOverlay)
    || (versionActive && versionOverlay);

  return {
    reviewActive,
    versionActive,
    codexOverlay,
    reviewOverlay,
    versionOverlay,
    isSurfaceInert,
    codexInstantExit: switchedFrom === "codex" && activeRight !== "codex",
    reviewInstantExit: switchedFrom === "review" && activeRight !== "review",
    versionInstantExit: switchedFrom === "versions" && activeRight !== "versions",
  };
}
