import { useRef } from "react";
import { captureReviewAnchor } from "@/lib/editor/reviewSelection";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { ContextualCodexPanel } from "@/components/codex/panel/ContextualCodexPanel";
import { EditorRightPanel } from "./rightPanel/EditorRightPanel";
import { EditorCanvasSwitcher } from "./EditorCanvasSwitcher";
import { EditorFloatingToolbar } from "./EditorFloatingToolbar";
import { useSelectionToolbar } from "@/hooks/useSelectionToolbar";
import { useEditorPanelsLayout } from "./useEditorPanelsLayout";
import type { EditorWorkspaceProps } from "./editorWorkspaceTypes";

export function EditorWorkspace({ ed, rev, ver, rightPanel, chapterId, bookId, headingNumber, isCodexOpen }: EditorWorkspaceProps) {
  const codex = useCodexPanel();
  const rootRef = useRef<HTMLDivElement>(null);
  const { position, clearSelection } = useSelectionToolbar();
  const layout = useEditorPanelsLayout({
    rootRef, isFocusMode: ed.isFocusMode, isRightOpen: rightPanel.isOpen,
    isCodexOpen, codexWidth: codex.panelWidth, lastOpenedSide: rightPanel.lastOpenedSide,
  });

  const readSelected = () => document.getSelection()?.toString().trim() ?? "";
  const handleCommentSelection = () => {
    if (rev.isPending) return;
    const anchor = captureReviewAnchor();
    if (!anchor) return;
    rev.updateDraft({ anchor });
    rightPanel.openTab("review");
    clearSelection();
  };
  const handleCreateFromSelection = () => {
    const raw = readSelected();
    if (!raw) return;
    codex.openQuickCreate(raw.includes("\n") || raw.length > 80 ? { summary: raw } : { name: raw });
    clearSelection();
  };

  return (
    <div ref={rootRef} className="relative flex flex-1 min-h-0 overflow-hidden">
      <ContextualCodexPanel side="left" panel={codex} isOpen={isCodexOpen && !layout.codexSuppressed}
        overlay={layout.codexMode === "overlay"} inertBehindOverlay={layout.codexBehindOverlay} />
      <div inert={layout.isSurfaceInert || undefined} className="flex min-w-0 flex-1">
        <EditorFloatingToolbar position={isCodexOpen ? null : position}
          onFormat={ed.handleFormat} onComment={handleCommentSelection}
          onLookupCodex={() => { const t = readSelected(); if (t) codex.openLookupFromSelection(t); clearSelection(); }}
          onCreateCodex={handleCreateFromSelection} />
        <EditorCanvasSwitcher viewMode={ed.viewMode} book={ed.book} format={ed.bookFormat} font={ed.bookFont} bookId={bookId}
          chapterNumber={headingNumber} title={ed.title} onTitleChange={ed.setTitle} contentRef={ed.contentRef}
          text={ed.text} onTextChange={ed.setText} onSelectionChange={ed.updateActiveStyles}
          prevChapter={ed.prevChapter} nextChapter={ed.nextChapter}
          isFitMode={ed.isFitMode} onFitModeChange={ed.setIsFitMode} />
      </div>
      {!ed.isFocusMode && (
        <EditorRightPanel controller={rightPanel} ed={ed} rev={rev} ver={ver} bookId={bookId} chapterId={chapterId}
          overlay={layout.rightMode === "overlay"} suppressed={layout.rightSuppressed}
          inertBehindOverlay={layout.rightBehindOverlay} />
      )}
    </div>
  );
}
