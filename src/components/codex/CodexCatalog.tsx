import { Plus } from "lucide-react";
import { CodexCatalogCard } from "@/components/codex/CodexCatalogCard";
import { CatalogResults } from "@/components/shared/CatalogResults";
import { codexLabels } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";
import panels from "@/components/shared/panelWorkspace.module.css";
import styles from "@/components/codex/codexCatalog.module.css";

export function CodexCatalog({ hub }: { hub: CodexHub }) {
  const scope = hub.scope;
  return (
    <div data-codex-catalog className={styles.catalog} data-view={hub.view}>
      <CatalogResults title="Suas fichas" count={`(${hub.visible.length})`}
        view={hub.view} onChange={hub.setView} label="Visualização do Códice" />
      <div className={styles.grid}>
        <div className={panels.createItem}>
          <button type="button" aria-label="Nova ficha" onClick={() => hub.setCreating(true)}
            disabled={!hub.canCreate || hub.isLoading} className={panels.createCard}>
            <Plus size={28} strokeWidth={1.5} aria-hidden="true" />
            <span className="font-display text-2xl">Nova ficha</span>
            <span className="text-xs text-muted">{codexLabels[hub.kind].singular} para sua história</span>
          </button>
        </div>
        {scope && hub.visible.map((entity) => <CodexCatalogCard key={entity.id} entity={entity} scope={scope} />)}
      </div>
    </div>
  );
}
