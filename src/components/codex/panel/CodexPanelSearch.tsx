import { Search, Star, X } from "lucide-react";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelSearch({ panel }: { panel: CodexPanelStore }) {
  const chipBase = "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer";
  const chipIdle = "border-border bg-background text-muted hover:text-foreground";
  const chipActive = "border-primary bg-primary-soft text-primary font-semibold";

  return (
    <div className={styles.searchArea}>
      <div className="relative flex items-center">
        <Search size={14} aria-hidden="true" className="pointer-events-none absolute left-2.5 text-muted" />
        <input type="search" value={panel.query} onChange={(e) => panel.setQuery(e.target.value)}
          aria-label="Buscar no Códice" placeholder="Buscar fichas..."
          className="h-8 w-full rounded-lg border border-control-border bg-background pl-8 pr-8 text-xs text-foreground" />
        {panel.query && (
          <button type="button" aria-label="Limpar busca" onClick={() => panel.setQuery("")}
            className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:text-foreground">
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <select aria-label="Filtrar por tipo" value={panel.entityTypeFilter}
          onChange={(e) => panel.setEntityTypeFilter(e.target.value)}
          className="h-6 max-w-[140px] rounded-full border border-border bg-background px-2 text-[11px] text-foreground">
          <option value="all">Todos os tipos</option>
          {panel.types.map((t) => <option key={t.id} value={t.id}>{t.plural_name}</option>)}
        </select>
        <button type="button" aria-pressed={panel.favoritesOnly}
          onClick={() => panel.setFavoritesOnly(!panel.favoritesOnly)}
          className={`${chipBase} ${panel.favoritesOnly ? chipActive : chipIdle}`}>
          <Star size={11} aria-hidden="true" fill={panel.favoritesOnly ? "currentColor" : "none"} />Favoritos
        </button>
      </div>
    </div>
  );
}
