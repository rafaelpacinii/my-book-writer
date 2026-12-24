import { FileText } from "lucide-react";
import { Link } from "react-router";
import { codexEditorHref } from "@/utils/codexHub";
import type { DraftField } from "@/types/codexEditing";
import type { CodexScopeInput } from "@/types/codex";

interface Props {
  field: DraftField;
  scope: CodexScopeInput;
  entityId: string;
}

export function DocumentField({ field, scope, entityId }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3">
      <div className="min-w-0">
        <p className="text-xs font-bold text-foreground">{field.label}</p>
        <p className="mt-1 text-xs text-muted">
          {field.id
            ? "Documento narrativo focado com histórico de versões."
            : "Salve a ficha para abrir o editor narrativo."}
        </p>
      </div>
      {field.id && (
        <Link
          to={codexEditorHref(scope, entityId, field.id)}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground hover:bg-primary-hover"
        >
          <FileText size={14} aria-hidden="true" />
          Abrir editor
        </Link>
      )}
    </div>
  );
}
