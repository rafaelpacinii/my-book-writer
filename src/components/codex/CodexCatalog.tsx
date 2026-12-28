import { useBooks } from "@/hooks/useBooks";
import { CodexCatalogCard } from "@/components/codex/CodexCatalogCard";
import { CodexEncyclopediaToolbar } from "@/components/codex/CodexEncyclopediaToolbar";
import type { CodexHub } from "@/hooks/useCodexHub";
import styles from "@/components/codex/codexCatalog.module.css";

export function CodexCatalog({ hub }: { hub: CodexHub }) {
  const titles = new Map(useBooks(hub.profileId).books.map(b => [b.id, b.title]));
  const scope = hub.scope;

  return (
    <div data-codex-catalog className={styles.catalog} data-view={hub.view}>
      <CodexEncyclopediaToolbar hub={hub} />
      {scope && hub.visible.length > 0 && (
        <div className={styles.grid}>
          {hub.visible.map((entity) => (
            <CodexCatalogCard key={entity.id} entity={entity} scope={scope}
              origin={titles.get(entity.origin_book_id ?? "")} types={hub.types} archived={Boolean(hub.context?.is_archived)}
              onToggleFavorite={(item) => void hub.toggleFavorite(item)} />
          ))}
        </div>
      )}
    </div>
  );
}
