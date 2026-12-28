import { parseEntityTags } from "@/utils/codexDossier";
import { CodexTypeTabs } from "./CodexTypeTabs";
import { Search, Star, X } from "lucide-react";
import { LibraryViewToggle } from "@/components/library/LibraryViewToggle";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexEncyclopediaToolbar({ hub }: { hub: CodexHub }) {
  const tags = [...new Set(hub.entities.flatMap(e => parseEntityTags(e.tags_json)))].sort();
  const hasActiveFilter = Boolean(hub.search.trim() || hub.favoritesOnly || hub.statusFilter || hub.tag || hub.kind !== "all");
  const clearLabel = hub.favoritesOnly || hub.statusFilter || hub.tag ? "Limpar filtros" : "Limpar busca";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="library-search min-w-[200px] flex-1">
          <Search aria-hidden="true" size={16} />
          <input type="search" aria-label="Buscar fichas" placeholder="Buscar por nome, papel, tag ou tipo…"
            value={hub.search} onChange={(event) => hub.setSearch(event.target.value)} />
        </label>
        <button type="button" data-motion="toggle" aria-pressed={hub.favoritesOnly}
          onClick={() => hub.setFavoritesOnly(!hub.favoritesOnly)}
          className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs ${hub.favoritesOnly
            ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-surface text-foreground"}`}>
          <Star size={13} aria-hidden="true" fill={hub.favoritesOnly ? "currentColor" : "none"} />Favoritos
        </button>
        {hub.availableStatuses.length > 0 && (
          <select aria-label="Filtrar por status" value={hub.statusFilter}
            onChange={(event) => hub.setStatusFilter(event.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground">
            <option value="">Todos os status</option>
            {hub.availableStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        )}
        {tags.length > 0 && (
          <select aria-label="Filtrar por tag" value={hub.tag} onChange={e => hub.setTag(e.target.value)}
            className="h-9 max-w-full rounded-lg border border-border bg-surface px-2 text-xs">
            <option value="">Todas as tags</option>
            {tags.map(tag => <option key={tag}>{tag}</option>)}
          </select>
        )}
        {hasActiveFilter && (
          <button type="button" data-motion="link" onClick={hub.clearFilters}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-primary hover:bg-surface-hover">
            <X size={13} aria-hidden="true" />{clearLabel}
          </button>
        )}
      </div>
      <CodexTypeTabs hub={hub} compact />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-foreground">
          Suas fichas <span className="font-sans text-xs font-normal tabular-nums text-muted">({hub.visible.length})</span>
        </h2>
        <LibraryViewToggle label="Visualização do Códice" view={hub.view} onChange={hub.setView} />
      </div>
    </div>
  );
}
