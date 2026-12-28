import { Lock, Pencil, Trash2 } from "lucide-react";
import { CodexTypeIcon } from "@/components/codex/CodexTypeIcon";
import { codexLabels } from "@/utils/codexHub";
import type { CodexEntityType } from "@/types/codex";

interface Props {
  type: CodexEntityType;
  count: number;
  readOnly: boolean;
  onEdit: (type: CodexEntityType) => void;
  onDelete: (type: CodexEntityType) => void;
}

export function CodexTypeCard({ type, count, readOnly, onEdit, onDelete }: Props) {
  const familyLabel = codexLabels[type.family]?.singular ?? type.family;

  return (
    <article data-motion="card" className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <CodexTypeIcon name={type.icon} size={18} />
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-foreground">{type.name}</h3>
          <p className="text-xs text-muted">{type.plural_name} · {count} {count === 1 ? "ficha" : "fichas"}</p>
          <p className="mt-1 text-[11px] text-muted">
            Família: {familyLabel}{type.can_be_pov ? " · POV" : ""}{type.can_be_location ? " · Local" : ""}
          </p>
        </div>
      </div>
      {type.is_system || readOnly ? (
        <span title="Tipo inicial protegido" className="p-1 text-muted"><Lock size={14} aria-hidden="true" /></span>
      ) : (
        <div className="flex shrink-0 gap-1">
          <button type="button" data-motion="icon" aria-label={`Editar ${type.name}`}
            onClick={() => onEdit(type)} className="rounded p-1.5 text-muted hover:text-foreground">
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button type="button" data-motion="icon" aria-label={`Remover ${type.name}`}
            onClick={() => onDelete(type)} className="rounded p-1.5 text-muted hover:text-danger">
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  );
}
