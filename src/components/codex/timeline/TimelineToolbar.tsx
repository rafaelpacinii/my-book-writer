import { ArrowLeft, Plus } from "lucide-react";
import { Link } from "react-router";
import { codexHref, contextKey } from "@/utils/codexHub";
import type { CodexContext } from "@/types/codex";

interface Props {
  contexts: CodexContext[];
  activeContext: CodexContext | null;
  canCreate: boolean;
  onChooseContext: (key: string) => void;
  onCreate: () => void;
}

export function TimelineToolbar({ contexts, activeContext, canCreate, onChooseContext, onCreate }: Props) {
  const backHref = activeContext ? codexHref(activeContext, "character") : "/codex";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link to={backHref} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground">
        <ArrowLeft size={14} aria-hidden="true" />Voltar ao Códice
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        {contexts.length > 0 && (
          <select aria-label="Contexto da linha do tempo"
            value={activeContext ? contextKey(activeContext) : ""}
            onChange={(e) => onChooseContext(e.target.value)}
            className="h-9 rounded-lg border border-control-border bg-surface px-3 text-xs font-medium text-foreground">
            {contexts.map((c) => <option key={contextKey(c)} value={contextKey(c)}>{c.name}</option>)}
          </select>
        )}
        {canCreate && (
          <button type="button" onClick={onCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground hover:bg-primary-hover">
            <Plus size={14} aria-hidden="true" />Novo evento
          </button>
        )}
      </div>
    </div>
  );
}
