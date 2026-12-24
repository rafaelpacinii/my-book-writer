import { ArrowLeft, History } from "lucide-react";
import { Link } from "react-router";
import { EditorToolbar } from "@/components/books/editor/EditorToolbar";
import { EditorSaveIndicator } from "@/components/books/editor/EditorSaveIndicator";
import { codexSheetHref } from "@/utils/codexHub";
import type { CodexDocumentEditorState } from "@/hooks/useCodexDocumentEditor";

interface Props {
  ed: CodexDocumentEditorState;
  entityId: string;
}

export function CodexEditorHeader({ ed, entityId }: Props) {
  const backHref = ed.scope ? codexSheetHref(ed.scope, entityId) : "/codex";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          to={backHref}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Voltar à ficha
        </Link>
        {!ed.archived && (
          <EditorToolbar
            onFormat={ed.handleFormat}
            onUndo={ed.handleUndo}
            onRedo={ed.handleRedo}
            isBold={ed.isBold}
            isItalic={ed.isItalic}
            isUnderline={ed.isUnderline}
          />
        )}
      </div>
      <div className="flex items-center gap-3">
        {!ed.archived && (
          <EditorSaveIndicator
            status={ed.saveStatus}
            autosaveEnabled={ed.autosaveEnabled}
            onSave={() => void ed.saveNow()}
          />
        )}
        <button
          type="button"
          onClick={() => ed.setHistoryOpen(!ed.historyOpen)}
          aria-pressed={ed.historyOpen}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
            ed.historyOpen
              ? "border-primary bg-primary-soft text-primary"
              : "border-border bg-surface text-foreground hover:bg-surface-hover"
          }`}
        >
          <History size={14} aria-hidden="true" />
          Histórico ({ed.versions.length})
        </button>
      </div>
    </header>
  );
}
