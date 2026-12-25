import { Search } from "lucide-react";
import { codexKinds, codexLabels } from "@/utils/codexHub";
import type { CodexEntity, CodexKind } from "@/types/codex";

interface Props {
  kind: CodexKind;
  onKindChange: (kind: CodexKind) => void;
  query: string;
  onQueryChange: (query: string) => void;
  visible: CodexEntity[];
  isLoading: boolean;
  error: string | null;
  onSelect: (id: string) => void;
}

export function QuickPeekEntityList(props: Props) {
  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
      <div className="flex gap-1 rounded-lg bg-background p-1">
        {codexKinds.map((k) => (
          <button key={k} type="button" aria-pressed={props.kind === k} onClick={() => props.onKindChange(k)}
            className={`flex-1 rounded-md py-1.5 text-[11px] font-semibold ${
              props.kind === k ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground"
            }`}>
            {codexLabels[k].plural}
          </button>
        ))}
      </div>
      <label className="relative flex items-center">
        <Search size={14} className="pointer-events-none absolute left-2.5 text-muted" aria-hidden="true" />
        <input type="search" value={props.query} onChange={(e) => props.onQueryChange(e.target.value)}
          onKeyDown={(event) => { if (event.key !== "Escape") event.stopPropagation(); }}
          placeholder="Buscar ficha..." aria-label="Buscar ficha no Códice"
          className="h-8 w-full rounded-lg border border-control-border bg-background pl-8 pr-2.5 text-xs text-foreground" />
      </label>

      {props.isLoading ? (
        <div className="skeleton-pulse h-24 rounded-lg" />
      ) : props.error ? null : props.visible.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">Nenhuma ficha encontrada neste contexto.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {props.visible.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => props.onSelect(item.id)}
                className="flex w-full flex-col items-start rounded-lg border border-border bg-background p-2.5 text-left hover:border-primary">
                <span className="text-xs font-bold text-foreground">{item.name}</span>
                {item.role && <span className="text-[11px] text-muted">{item.role}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
