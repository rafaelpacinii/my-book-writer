import type { CodexDocumentVersionSummary } from "@/types/codexDocument";

interface Props {
  versions: CodexDocumentVersionSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function CodexDocVersionList({ versions, selectedId, onSelect }: Props) {
  if (versions.length === 0) {
    return (
      <p className="text-xs text-muted">
        Nenhuma versão registrada ainda. Salve uma versão manual ou edite o documento.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {versions.map((v) => (
        <li key={v.id}>
          <button
            type="button"
            aria-pressed={selectedId === v.id}
            onClick={() => onSelect(v.id)}
            className={`flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-lg border p-2.5 text-left transition-colors ${
              selectedId === v.id
                ? "border-primary bg-primary-soft"
                : "border-border bg-background hover:bg-surface-hover"
            }`}
          >
            <span className="text-xs font-bold text-foreground">Versão #{v.version_number}</span>
            <span className="text-[11px] text-muted">{v.description || v.title} · {v.word_count} palavras</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
