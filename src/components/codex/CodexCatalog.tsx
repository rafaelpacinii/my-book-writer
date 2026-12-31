import { useEffect, useMemo, useRef, useState } from "react";
import { useBooks } from "@/hooks/useBooks";
import { CodexCatalogCard } from "@/components/codex/CodexCatalogCard";
import { CodexEncyclopediaToolbar } from "@/components/codex/CodexEncyclopediaToolbar";
import { normalizeCodexSearch } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";
import styles from "@/components/codex/codexCatalog.module.css";

export function CodexCatalog({ hub }: { hub: CodexHub }) {
  const titles = new Map(useBooks(hub.profileId).books.map((b) => [b.id, b.title]));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const scope = hub.scope;

  const homonymNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of hub.entities) {
      const key = normalizeCodexSearch(e.name);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [hub.entities]);

  useEffect(() => {
    if (!selectedId) return;
    gridRef.current?.querySelector<HTMLElement>(`[data-codex-id="${selectedId}"] a`)?.focus({ preventScroll: true });
  }, [hub.view, selectedId]);

  return (
    <div data-codex-catalog className={styles.catalog} data-view={hub.view}>
      <CodexEncyclopediaToolbar hub={hub} />
      {scope && hub.visible.length > 0 && (
        <div ref={gridRef} className={styles.grid}>
          {hub.visible.map((entity) => (
            <CodexCatalogCard key={entity.id} entity={entity} scope={scope}
              origin={titles.get(entity.origin_book_id ?? "")} types={hub.types}
              archived={Boolean(hub.context?.is_archived)}
              isHomonym={(homonymNames.get(normalizeCodexSearch(entity.name)) ?? 0) > 1}
              isSelected={selectedId === entity.id}
              onSelect={() => setSelectedId(entity.id)}
              onToggleFavorite={(item) => void hub.toggleFavorite(item)} />
          ))}
        </div>
      )}
    </div>
  );
}
