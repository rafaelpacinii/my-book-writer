import { EditorFocusHeader } from "./EditorFocusHeader";
import { EditorHeader } from "./EditorHeader";
import { EditorHeaderActions } from "./EditorHeaderActions";
import { EditorToolbar } from "./EditorToolbar";
import type { MainEditorState } from "./mainTypes";

export function EditorTopBars({ state, bookId }: { state: MainEditorState; bookId: string }) {
  const { ed, rev, ver, isReviewOpen, setIsReviewOpen, isVersionOpen, setIsVersionOpen, isCodexOpen, setIsCodexOpen } = state;
  if (ed.isFocusMode) return (
    <EditorFocusHeader title={ed.title} onExitFocus={() => ed.setIsFocusMode(false)}
      codexOpen={isCodexOpen} toggleCodex={() => setIsCodexOpen(!isCodexOpen)} />
  );

  return (
    <EditorHeader>
      <EditorToolbar
        onFormat={ed.handleFormat} onUndo={ed.handleUndo} onRedo={ed.handleRedo}
        isBold={ed.isBold} isItalic={ed.isItalic} isUnderline={ed.isUnderline}
      />
      <EditorHeaderActions
        bookId={bookId} chapterId={ed.chapter?.id || ""}
        onOpenSettings={() => ed.setIsSettingsModalOpen(true)} onToggleFocus={() => ed.setIsFocusMode(true)}
        isReviewOpen={isReviewOpen} onToggleReview={() => setIsReviewOpen(!isReviewOpen)}
        openCommentsCount={rev.openCommentsCount} needsRecheck={rev.needsRecheck}
        isVersionOpen={isVersionOpen} onToggleVersion={() => setIsVersionOpen(!isVersionOpen)}
        versionsCount={ver.versions.length}
        isCodexOpen={isCodexOpen} onToggleCodex={() => setIsCodexOpen(!isCodexOpen)}
      />
    </EditorHeader>
  );
}
