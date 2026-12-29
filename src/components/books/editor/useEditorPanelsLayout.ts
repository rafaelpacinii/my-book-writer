import { useLayoutEffect, useState, type RefObject } from "react";
import { computeEditorPanelsLayout, type EditorPanelSide } from "@/utils/editorPanelsLayout";

export function useEditorPanelsLayout(options: {
  rootRef: RefObject<HTMLDivElement | null>;
  isFocusMode: boolean;
  isRightOpen: boolean;
  isCodexOpen: boolean;
  codexWidth: number;
  lastOpenedSide: EditorPanelSide;
}) {
  const { rootRef, isFocusMode, isRightOpen, isCodexOpen, codexWidth, lastOpenedSide } = options;
  const [containerWidth, setContainerWidth] = useState(0);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootRef]);

  return computeEditorPanelsLayout({
    containerWidth,
    isFocusMode,
    codexOpen: isCodexOpen,
    codexWidth,
    rightOpen: isRightOpen,
    lastOpenedSide,
  });
}
