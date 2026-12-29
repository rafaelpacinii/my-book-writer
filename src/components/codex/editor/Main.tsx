import { useRef } from "react";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { EditorSaveIndicator } from "@/components/books/editor/EditorSaveIndicator";
import { useCodexOverlayMode } from "@/hooks/useCodexOverlayMode";
import { CodexEditorHeader } from "./CodexEditorHeader";
import { CodexEditorCanvas } from "./CodexEditorCanvas";
import { CodexDocVersionPanel } from "./CodexDocVersionPanel";
import { useCodexDocumentEditor } from "@/hooks/useCodexDocumentEditor";
import { useSaveBeforeNavigation } from "@/hooks/useSaveBeforeNavigation";

interface Props {
  bookId: string | null;
  seriesId: string | null;
  universeId: string | null;
  entityId: string;
  fieldId: string;
}

export function Main(props: Props) {
  const ed = useCodexDocumentEditor(props);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const overlay = useCodexOverlayMode(workspaceRef, ed.historyOpen, 384, 0);
  useSaveBeforeNavigation(Boolean(ed.doc && !ed.archived), ed.saveNow);

  if (ed.error && !ed.doc) {
    return <div className="p-6"><ErrorState message={ed.error} onRetry={ed.retry} /></div>;
  }

  return (
    <LoadingRegion isLoading={ed.isLoading && !ed.doc} label="Carregando documento narrativo"
      skeleton={<div className="h-full w-full p-8"><div className="skeleton-pulse h-96 rounded-xl" /></div>}>
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground">
        <CodexEditorHeader ed={ed} entityId={props.entityId} />
        <div ref={workspaceRef} className="relative flex min-h-0 flex-1 overflow-hidden">
          <div inert={ed.historyOpen && overlay ? true : undefined} className="flex min-w-0 flex-1">
            <CodexEditorCanvas ed={ed} />
          </div>
          <CodexDocVersionPanel ed={ed} overlay={overlay} />
        </div>
        <footer role="region" aria-label="Status do documento"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-4 py-2 text-xs text-muted select-none">
          <span>
            <strong className="font-medium text-foreground">{ed.wordCount.toLocaleString("pt-BR")}</strong>{" "}
            {ed.wordCount === 1 ? "palavra" : "palavras"} · {ed.readingTime}
          </span>
          {!ed.archived ? (
            <EditorSaveIndicator status={ed.saveStatus} autosaveEnabled={ed.autosaveEnabled} onSave={() => void ed.saveNow()} />
          ) : <span>Somente leitura (arquivado)</span>}
        </footer>
      </div>
    </LoadingRegion>
  );
}
