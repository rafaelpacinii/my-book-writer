import { Archive, Search, Star } from "lucide-react";
import { codexFilterClearLabel, formatCodexFilterSummary } from "@/utils/codexHub";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";

const box = "flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto p-5 text-center text-xs text-muted";
const btn = "mt-1 inline-flex h-8 items-center rounded-lg border border-control-border bg-background px-3 text-xs font-medium text-foreground hover:bg-surface-hover";

export function CodexPanelState({ panel }: { panel: CodexPanelStore }) {
  if (panel.isLoading && (!panel.hasLoaded || panel.items.length === 0)) {
    return <p role="status" className="min-h-0 flex-1 p-4 text-xs text-muted">Carregando fichas…</p>;
  }
  if (panel.error) {
    return (
      <div role="alert" className="min-h-0 flex-1 p-4 text-xs text-danger">
        <p>{panel.error}</p>
        <button type="button" data-motion="link" onClick={panel.refresh} className="mt-2 font-semibold underline">
          Tentar novamente
        </button>
      </div>
    );
  }
  const favoritesOnlyEmpty = panel.favoritesOnly && !panel.query.trim()
    && panel.entityTypeFilter === "all" && !panel.statusFilter.trim();
  if (favoritesOnlyEmpty) {
    return (
      <div className={box}>
        <Star size={20} aria-hidden="true" className="text-warning" />
        <p className="font-semibold text-foreground">Nenhuma ficha favorita ainda.</p>
        <p>Use a estrela em uma ficha para fixá-la aqui e encontrá-la mais rápido.</p>
        <button type="button" data-motion="secondary" onClick={panel.clearFilters} className={btn}>Ver todas as fichas</button>
      </div>
    );
  }
  if (panel.hasAnyFilter || (panel.tree?.root.entity_count ?? 0) > 0) {
    const args = {
      query: panel.query, typeFilter: panel.entityTypeFilter,
      favoritesOnly: panel.favoritesOnly, statusFilter: panel.statusFilter, types: panel.types,
    };
    const label = formatCodexFilterSummary(args);
    return (
      <div className={box}>
        <Search size={20} aria-hidden="true" />
        <p className="font-semibold text-foreground">Nenhum resultado encontrado.</p>
        {label && <p>Filtro ativo: <span className="font-medium text-foreground">{label}</span></p>}
        <button type="button" data-motion="secondary" onClick={panel.clearFilters} className={btn}>{codexFilterClearLabel(args)}</button>
      </div>
    );
  }
  if (panel.isArchived) {
    return (
      <div className={box}>
        <Archive size={20} aria-hidden="true" />
        <p className="font-semibold text-foreground">Códice arquivado · Somente leitura.</p>
        <p>Este contexto não possui fichas e não aceita novas criações.</p>
      </div>
    );
  }
  return (
    <div className={box}>
      <p className="font-semibold text-foreground">Este Códice ainda não possui fichas.</p>
      <p>Crie a primeira personagem, lugar ou conceito para consultar durante a escrita.</p>
      <button type="button" data-motion="primary" onClick={() => panel.openQuickCreate(null)}
        className="mt-1 inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">
        Nova ficha
      </button>
    </div>
  );
}
