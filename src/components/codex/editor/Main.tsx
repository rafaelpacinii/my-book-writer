import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { CodexEditorHeader } from "./CodexEditorHeader";
import { CodexEditorCanvas } from "./CodexEditorCanvas";
import { CodexDocVersionPanel } from "./CodexDocVersionPanel";
import { useCodexDocumentEditor } from "@/hooks/useCodexDocumentEditor";
import { useSaveBeforeNavigation } from "@/hooks/useSaveBeforeNavigation";

interface Props {
  bookId: string | null;
  universeId: string | null;
  entityId: string;
  fieldId: string;
}

export function Main(props: Props) {
  const ed = useCodexDocumentEditor(props);
  useSaveBeforeNavigation(Boolean(ed.doc && !ed.archived), ed.saveNow);

  if (ed.error && !ed.doc) {
    return (
      <div className="p-6">
        <ErrorState message={ed.error} onRetry={ed.retry} />
      </div>
    );
  }

  return (
    <LoadingRegion isLoading={ed.isLoading && !ed.doc} label="Carregando documento narrativo"
      skeleton={<div className="h-full w-full p-8"><div className="skeleton-pulse h-96 rounded-xl" /></div>}>
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground">
        <CodexEditorHeader ed={ed} entityId={props.entityId} />
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <CodexEditorCanvas ed={ed} />
          <CodexDocVersionPanel ed={ed} />
        </div>
        <footer className="flex items-center justify-between border-t border-border bg-surface px-4 py-2 text-xs text-muted">
          <span>
            <strong className="font-medium text-foreground">{ed.wordCount.toLocaleString("pt-BR")}</strong>{" "}
            {ed.wordCount === 1 ? "palavra" : "palavras"} · {ed.readingTime}
          </span>
          <span>Dossiê narrativo do Códice</span>
        </footer>
      </div>
    </LoadingRegion>
  );
}
