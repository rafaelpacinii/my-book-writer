import { Link } from "react-router";
import { BookOpen, BookMarked, Maximize2 } from "lucide-react";
import { EditorReviewButton } from "./EditorReviewButton";
import { EditorHistoryButton } from "./EditorHistoryButton";
import { LayoutAction } from "./LayoutAction";
import type { EditorActionProps } from "./editorActionTypes";
import styles from "./editorChrome.module.css";

export function CodexAction({ open, toggle }: { open: boolean; toggle: () => void }) {
  return (
    <button type="button" onClick={toggle} aria-pressed={open} title="Consultar Códice"
      className={styles.action} data-codex-toggle>
      <BookMarked size={16} /><span>Códice</span>
    </button>
  );
}

export function EditorSecondaryActions(props: EditorActionProps & { compact?: boolean }) {
  return (
    <>
      {props.compact && <CodexAction open={props.isCodexOpen} toggle={props.onToggleCodex} />}
      <EditorReviewButton isOpen={props.isReviewOpen} onToggle={props.onToggleReview}
        openCommentsCount={props.openCommentsCount} needsRecheck={props.needsRecheck} />
      <EditorHistoryButton isOpen={props.isVersionOpen} onToggle={props.onToggleVersion} count={props.versionsCount} />
      {!props.compact && (
        <>
          <span aria-hidden="true" className="mx-1.5 h-5 border-l border-border" />
          <LayoutAction onClick={props.onOpenSettings} />
        </>
      )}
      <Link to={`/books/preview?bookId=${encodeURIComponent(props.bookId)}&chapterId=${encodeURIComponent(props.chapterId)}`}
        aria-label="Ver livro completo" title="Ver livro completo" className={styles.action}>
        <BookOpen size={16} /><span>Ver livro</span>
      </Link>
      <button type="button" onClick={props.onToggleFocus} className={styles.action} title="Modo foco">
        <Maximize2 size={16} /><span>Modo foco</span>
      </button>
    </>
  );
}
