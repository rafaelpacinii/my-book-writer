import { useMemo } from "react";
import { CodexPanelGroup } from "./CodexPanelGroup";
import { groupInitialContextualCodex, rankContextualCodexEntities } from "@/utils/codexContextualSearch";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelList({ panel }: { panel: CodexPanelStore }) {
  const scope = panel.ownerScope;
  const hasQuery = Boolean(panel.query.trim());
  const ranked = useMemo(() => rankContextualCodexEntities(panel.items, {
    query: panel.query,
    entityTypeId: panel.entityTypeFilter === "all" ? null : panel.entityTypeFilter,
    favoritesOnly: panel.favoritesOnly,
    status: panel.statusFilter || null,
  }), [panel.items, panel.query, panel.entityTypeFilter, panel.favoritesOnly, panel.statusFilter]);

  const groups = useMemo(() => groupInitialContextualCodex(ranked), [ranked]);
  if (!scope) return null;

  if (panel.isLoading && panel.items.length === 0) {
    return <p className="p-4 text-xs text-muted">Carregando fichas…</p>;
  }
  if (panel.error) {
    return (
      <div role="alert" className="p-4 text-xs text-danger">
        <p>{panel.error}</p>
        <button type="button" onClick={panel.refresh} className="mt-2 font-semibold underline">Tentar novamente</button>
      </div>
    );
  }
  if (ranked.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-muted">
        <p>{hasQuery ? "Nenhuma ficha corresponde à busca." : "Este Códice ainda não possui fichas."}</p>
        {!panel.isArchived && (
          <button type="button" onClick={() => panel.openQuickCreate(hasQuery ? { name: panel.query.trim() } : null)}
            className="mt-2 font-semibold text-primary hover:underline">
            Criar nova ficha
          </button>
        )}
      </div>
    );
  }

  const covLabel = panel.effectiveCoverage?.kind === "universe" ? "Neste universo" : "Nesta obra";
  if (hasQuery) {
    return (
      <div className={styles.scroll}>
        <CodexPanelGroup title="Neste capítulo" list={ranked.filter((i) => i.match_tier === "chapter")} scope={scope} onSelect={panel.openEntityDetail} />
        <CodexPanelGroup title={covLabel} list={ranked.filter((i) => i.match_tier === "coverage")} scope={scope} onSelect={panel.openEntityDetail} />
        <CodexPanelGroup title="No restante do universo" list={ranked.filter((i) => i.match_tier === "rest_of_owner")} scope={scope} showOrigin onSelect={panel.openEntityDetail} />
      </div>
    );
  }

  return (
    <div className={styles.scroll}>
      <CodexPanelGroup title="Neste capítulo" list={groups.inChapter} scope={scope} onSelect={panel.openEntityDetail} />
      <CodexPanelGroup title={covLabel} list={groups.inCoverage} scope={scope} onSelect={panel.openEntityDetail} />
      <CodexPanelGroup title="Favoritos" list={groups.favorites} scope={scope} onSelect={panel.openEntityDetail} />
      <CodexPanelGroup title="Consultados recentemente" list={groups.recent} scope={scope} showOrigin onSelect={panel.openEntityDetail} />
    </div>
  );
}
