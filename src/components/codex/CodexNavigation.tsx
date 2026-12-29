import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { CodexFilters } from "@/components/codex/CodexFilters";
import { CodexEntryList } from "@/components/codex/CodexEntryList";
import type { CodexHub } from "@/hooks/useCodexHub";
import styles from "@/components/codex/codexStudio.module.css";

interface Props {
  hub: CodexHub;
  filtersOpen: boolean;
  toggleFilters: () => void;
  panelAttrs?: React.HTMLAttributes<HTMLElement> & { inert?: boolean };
  onTransitionEnd?: React.TransitionEventHandler<HTMLElement>;
}

export function CodexNavigation({ hub, filtersOpen, toggleFilters, panelAttrs, onTransitionEnd }: Props) {
  return (
    <aside id="codex-navigation" className={styles.rail} onTransitionEnd={onTransitionEnd}
      {...panelAttrs} aria-label="Navegador de fichas" data-filters-open={filtersOpen}>
      <button type="button" data-motion="toggle" className={styles.railToggle} onClick={toggleFilters}
        aria-expanded={filtersOpen} aria-controls="codex-filters">
        <SlidersHorizontal size={15} aria-hidden="true" />
        <span>Contexto e filtros</span>
        {hub.context && <span className="ml-auto truncate font-normal text-muted">{hub.context.name}</span>}
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-muted" />
      </button>
      <div id="codex-filters" className={styles.sheetFilters}><CodexFilters hub={hub} /></div>
      <div id="codex-panel" role="tabpanel" aria-labelledby={`codex-tab-${hub.kind}`}
        className="flex min-h-0 flex-1 flex-col"><CodexEntryList hub={hub} /></div>
    </aside>
  );
}
