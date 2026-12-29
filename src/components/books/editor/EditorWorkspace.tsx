import { useRef } from "react";
import { captureReviewAnchor } from "@/lib/editor/reviewSelection";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { ContextualCodexPanel } from "@/components/codex/panel/ContextualCodexPanel";
import { EditorSidebar } from "./EditorSidebar";
import { EditorCanvasSwitcher } from "./EditorCanvasSwitcher";
import { EditorReviewPanel } from "./review/EditorReviewPanel";
import { EditorVersionPanel } from "./EditorVersionPanel";
import { EditorFloatingToolbar } from "./EditorFloatingToolbar";
import { useSelectionToolbar } from "@/hooks/useSelectionToolbar";
import { useEditorPanelsLayout } from "./useEditorPanelsLayout";
import type { EditorWorkspaceProps } from "./editorWorkspaceTypes";

export function EditorWorkspace(props: EditorWorkspaceProps) {
  const { ed, rev, ver, chapterId, bookId, headingNumber, isReviewOpen, onOpenReview, onCloseReview, isVersionOpen, onCloseVersion, isCodexOpen } = props;
  const codex = useCodexPanel();
  const rootRef = useRef<HTMLDivElement>(null);
  const { position, clearSelection } = useSelectionToolbar();
  const layout = useEditorPanelsLayout({
    rootRef, isFocusMode: ed.isFocusMode, isDrawerOpen: ed.isDrawerOpen,
    isCodexOpen, isReviewOpen, isVersionOpen, codexWidth: codex.panelWidth,
  });

  const readSelected = () => document.getSelection()?.toString().trim() ?? "";
  const handleCommentSelection = () => {
    if (rev.isPending) return;
    const anchor = captureReviewAnchor();
    if (!anchor) return;
    rev.updateDraft({ anchor });
    onOpenReview();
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
      <div inert={layout.isSurfaceInert || undefined} className="flex min-w-0 flex-1">
        <EditorFloatingToolbar position={isCodexOpen ? null : position}
          onFormat={ed.handleFormat} onComment={handleCommentSelection}
          onLookupCodex={() => { const t = readSelected(); if (t) codex.openLookupFromSelection(t); clearSelection(); }}
          onCreateCodex={handleCreateFromSelection} />
        {!ed.isFocusMode && (
          <EditorSidebar chapters={ed.chapters} currentChapterId={chapterId} isOpen={ed.isDrawerOpen}
            onToggleOpen={() => ed.setIsDrawerOpen(!ed.isDrawerOpen)} onSelectChapter={ed.handleSelectChapter}
            onDeleteChapter={ed.requestDeleteChapter}
            onNewChapterClick={() => ed.setIsNewChapterModalOpen(true)} onReorderChapters={ed.handleReorderChapters} />
        )}
        <EditorCanvasSwitcher viewMode={ed.viewMode} book={ed.book} format={ed.bookFormat} font={ed.bookFont} bookId={bookId}
          chapterNumber={headingNumber} title={ed.title} onTitleChange={ed.setTitle} contentRef={ed.contentRef}
          text={ed.text} onTextChange={ed.setText} onSelectionChange={ed.updateActiveStyles}
          prevChapter={ed.prevChapter} nextChapter={ed.nextChapter}
          isFitMode={ed.isFitMode} onFitModeChange={ed.setIsFitMode} />
      </div>
      <EditorReviewPanel rev={rev} isOpen={layout.reviewActive} overlay={layout.reviewOverlay}
        instantExit={layout.reviewInstantExit} onClose={onCloseReview} />
      <EditorVersionPanel ver={ver} ed={ed} bookId={bookId} chapterId={chapterId}
        isOpen={layout.versionActive} overlay={layout.versionOverlay}
        instantExit={layout.versionInstantExit} onClose={onCloseVersion} />
      <ContextualCodexPanel panel={codex} isOpen={isCodexOpen} overlay={layout.codexOverlay}
        instantExit={layout.codexInstantExit} />
    </div>
  );
}
