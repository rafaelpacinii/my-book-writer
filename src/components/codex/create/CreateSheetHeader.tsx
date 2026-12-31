import { Link } from "react-router";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function CreateSheetHeader({ flow }: { flow: CodexDraftFlow }) {
  return (
    <header className={styles.header}>
      <div className="min-w-0">
        <Link to={flow.backHref} className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground">
          <ArrowLeft size={14} aria-hidden="true" />Voltar ao Códice
        </Link>
        <h1 className={styles.title}>Nova ficha</h1>
        <p className="text-xs text-muted">
          {flow.context ? `${flow.context.name} · ` : ""}Rascunho privado até concluir.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!flow.archived && (
          <>
            <Button type="button" variant="outline" className="min-h-9 px-3 text-xs"
              isLoading={flow.savingDraft} loadingLabel="Salvando…" disabled={flow.busy || !flow.scope}
              onClick={() => void flow.persistDraft()}>
              <Save size={14} aria-hidden="true" />Salvar rascunho
            </Button>
            {flow.draftId && (
              <Button type="button" variant="ghost" className="min-h-9 px-3 text-xs text-danger"
                disabled={flow.busy} onClick={() => flow.setDiscardOpen(true)}>
                <Trash2 size={14} aria-hidden="true" />Descartar rascunho
              </Button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
