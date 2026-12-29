import { Archive } from "lucide-react";
import { CodexPanelGroup } from "./CodexPanelGroup";
import { CodexPanelState } from "./CodexPanelState";
import { takeUniqueCodexEntities } from "@/utils/codexContextualSearch";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelList({ panel }: { panel: CodexPanelStore }) {
  const scope = panel.ownerScope;
  if (!scope) return null;

  if ((panel.isLoading && (!panel.hasLoaded || panel.items.length === 0)) || panel.error || panel.items.length === 0) {
    return <CodexPanelState panel={panel} />;
  }

  const covLabel = panel.effectiveCoverage?.kind === "universe" ? "Neste universo" : "Nesta obra";
  const inChapter = panel.items.filter((i) => i.match_tier === "chapter");
  const inCoverage = panel.items.filter((i) => i.match_tier === "coverage");
  const restOfOwner = panel.items.filter((i) => i.match_tier === "rest_of_owner");

  const used = new Set<string>();
  const initialChapter = takeUniqueCodexEntities(inChapter, used, 12);
  const initialCoverage = takeUniqueCodexEntities(inCoverage, used, 12);
  const initialFavorites = takeUniqueCodexEntities(panel.favoriteItems, used, 8);
  const initialRecent = takeUniqueCodexEntities(panel.recentItems, used, 6);
  const remaining = takeUniqueCodexEntities(panel.items, used, panel.items.length);

  return (
    <div ref={panel.listScrollRef} className={styles.scroll}>
      {panel.isArchived && (
        <p className="flex items-center gap-1.5 rounded-lg bg-surface-hover px-2.5 py-1.5 text-[11px] text-muted">
          <Archive size={13} aria-hidden="true" />Códice arquivado · Somente leitura
        </p>
      )}
      {panel.hasAnyFilter ? (
        <>
          <p role="status" className="text-[11px] text-muted tabular-nums">
            {panel.totalCount} {panel.totalCount === 1 ? "resultado" : "resultados"}
          </p>
          <CodexPanelGroup title="Neste capítulo" list={inChapter} scope={scope} onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title={covLabel} list={inCoverage} scope={scope} onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title="No restante do universo" list={restOfOwner} scope={scope} showOrigin onSelect={panel.openEntityDetail} />
        </>
      ) : (
        <>
          <CodexPanelGroup title="Neste capítulo" list={initialChapter} scope={scope} onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title={covLabel} list={initialCoverage} scope={scope} onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title="Favoritos" list={initialFavorites} scope={scope} onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title="Consultados recentemente" list={initialRecent} scope={scope} showOrigin onSelect={panel.openEntityDetail} />
          <CodexPanelGroup title="Todas as fichas" list={remaining} scope={scope} showOrigin onSelect={panel.openEntityDetail} />
        </>
      )}
      {panel.hasMore && (
        <button type="button" data-motion="secondary" disabled={panel.isLoadingMore} onClick={panel.loadMore}
          className="inline-flex h-8 w-full shrink-0 items-center justify-center rounded-lg border border-control-border bg-background px-3 text-xs font-medium text-foreground hover:bg-surface-hover disabled:opacity-50">
          {panel.isLoadingMore ? "Carregando…" : `Carregar mais (${panel.items.length} de ${panel.totalCount})`}
        </button>
      )}
    </div>
  );
}
