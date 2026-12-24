import { RotateCcw, Trash2, X } from "lucide-react";
import type { DiffPart } from "@/types/chapterVersion";
import type { CodexDocumentVersion } from "@/types/codexDocument";

interface Props {
  version: CodexDocumentVersion;
  diffParts: DiffPart[];
  archived: boolean;
  busy: boolean;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function CodexDocDiffView(props: Props) {
  const { version, diffParts, archived, busy, onRestore, onDelete, onClose } = props;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground">
            Comparando Versão #{version.version_number} com atual
          </p>
          <p className="truncate text-[11px] text-muted">{version.description || version.title}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar comparação"
          className="rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto rounded-lg border border-border bg-surface p-3 font-serif text-xs leading-relaxed">
        {diffParts.length === 0 ? (
          <p className="text-muted">Sem diferenças em relação ao texto atual.</p>
        ) : diffParts.map((part, index) => (
          <span
            key={index}
            className={
              part.type === "added"
                ? "bg-success-soft text-success"
                : part.type === "removed"
                  ? "bg-danger-soft text-danger line-through"
                  : ""
            }
          >
            {part.value}
          </span>
        ))}
      </div>
      {!archived && (
        <div className="flex items-center justify-between gap-2">
          <button type="button" disabled={busy} onClick={() => onRestore(version.id)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
            <RotateCcw size={13} aria-hidden="true" />Restaurar versão
          </button>
          <button type="button" disabled={busy} onClick={() => onDelete(version.id)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50">
            <Trash2 size={13} aria-hidden="true" />Excluir
          </button>
        </div>
      )}
    </div>
  );
}
