import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Compass, Orbit, Search } from "lucide-react";
import { contextKey, normalizeCodexSearch } from "@/utils/codexHub";
import type { CodexContext } from "@/types/codex";

interface Props {
  contexts: CodexContext[];
  activeKey: string;
  onSelect: (key: string) => void;
  onOpenDirectory: () => void;
}

export function CodexContextPopover({ contexts, activeKey, onSelect, onOpenDirectory }: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const needle = normalizeCodexSearch(query.trim());
  const matches = contexts.filter((item) => !needle || normalizeCodexSearch(item.name).includes(needle));
  const groups = (["universe", "series", "book"] as const)
    .map((kind) => ({ kind, items: matches.filter((item) => item.kind === kind) }))
    .filter((group) => group.items.length > 0);

  return (
    <div role="dialog" aria-label="Selecionar universo ou livro"
      className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
      <div className="border-b border-border p-2">
        <label className="flex h-8 items-center gap-2 rounded-lg border border-border bg-background px-2.5">
          <Search size={13} aria-hidden="true" className="shrink-0 text-muted" />
          <input ref={inputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label="Filtrar universos e livros" placeholder="Filtrar universos e livros…"
            className="w-full min-w-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted" />
        </label>
      </div>
      <div className="max-h-64 overflow-y-auto p-1.5">
        {groups.length === 0 ? (
          <p className="px-2.5 py-4 text-center text-xs text-muted">Nenhum mundo ou livro encontrado.</p>
        ) : groups.map((group) => (
          <div key={group.kind} className="mb-1.5 last:mb-0">
            <p className="px-2 py-1 text-[11px] font-semibold text-muted">
              {group.kind === "universe" ? "Universos" : group.kind === "series" ? "Séries" : "Livros avulsos"}
            </p>
            {group.items.map((item) => {
              const key = contextKey(item);
              const active = key === activeKey;
              const Icon = item.kind === "universe" ? Orbit : BookOpen;
              return (
                <button key={key} type="button" data-motion="list-item" onClick={() => onSelect(key)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${active
                    ? "bg-primary-soft font-semibold text-primary" : "text-foreground hover:bg-surface-hover"}`}>
                  <Icon size={13} aria-hidden="true" className="shrink-0 opacity-80" />
                  <span className="flex-1 truncate">{item.name}</span>
                  {item.is_archived && <span className="shrink-0 text-[10px] font-normal text-muted">(arquivado)</span>}
                  {active && <Check size={13} aria-hidden="true" className="shrink-0" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="border-t border-border p-1.5">
        <button type="button" data-motion="nav" onClick={onOpenDirectory}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-primary hover:bg-primary-soft">
          <Compass size={13} aria-hidden="true" />Biblioteca
        </button>
      </div>
    </div>
  );
}
