import { X } from "lucide-react";
import { CodexDocVersionActions } from "./CodexDocVersionActions";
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
          <p className="text-xs font-bold text-foreground">Comparando Versão #{version.version_number} com atual</p>
          <p className="truncate text-[11px] text-muted">{version.description || version.title}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar comparação"
          className="cursor-pointer rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto rounded-lg border border-border bg-surface p-3 font-serif text-xs leading-relaxed">
        {diffParts.length === 0 ? (
          <p className="text-muted">Sem diferenças em relação ao texto atual.</p>
        ) : diffParts.map((part, index) => (
          part.type === "added" ? (
            <ins key={index} className="rounded-[2px] bg-success-soft text-success underline decoration-success/70 decoration-dotted underline-offset-2">
              <span className="sr-only">Adicionado: </span>{part.value}
            </ins>
          ) : part.type === "removed" ? (
            <del key={index} className="rounded-[2px] bg-danger-soft text-danger line-through">
              <span className="sr-only">Removido: </span>{part.value}
            </del>
          ) : <span key={index}>{part.value}</span>
        ))}
      </div>
      {!archived && (
        <CodexDocVersionActions version={version} busy={busy} onRestore={onRestore} onDelete={onDelete} />
      )}
    </div>
  );
}
