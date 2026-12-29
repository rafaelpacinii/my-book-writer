import { PanelRightClose } from "lucide-react";
import type { EditorRightTab } from "../useEditorRightPanelState";
import { CLOSE_TITLES, RIGHT_PANEL_TABS, useRightPanelHeader } from "./useRightPanelHeader";
import styles from "./editorRightPanel.module.css";

interface Props {
  activeTab: EditorRightTab;
  chaptersCount: number;
  openCommentsCount: number;
  needsRecheck: boolean;
  versionsCount: number;
  onSelectTab: (tab: EditorRightTab) => void;
  onClose: () => void;
}

export function EditorRightPanelHeader(p: Props) {
  const vm = useRightPanelHeader(p.activeTab, p.onSelectTab);
  const countFor = (id: EditorRightTab) => id === "chapters" ? p.chaptersCount : id === "review" ? p.openCommentsCount : p.versionsCount;

  return (
    <div ref={vm.headerRef} className={styles.header}>
      {vm.compact ? (
        <select aria-label="Selecionar vista do painel direito" className={styles.compactSelect}
          value={p.activeTab} onChange={(e) => p.onSelectTab(e.target.value as EditorRightTab)}>
          {RIGHT_PANEL_TABS.map(({ id, label }) => (
            <option key={id} value={id}>{`${label} (${countFor(id)})`}</option>
          ))}
        </select>
      ) : (
        <div role="tablist" aria-label="Painéis do editor" className={styles.tablist}>
          {RIGHT_PANEL_TABS.map(({ id, label }, index) => {
            const selected = p.activeTab === id;
            const count = countFor(id);
            return (
              <button key={id} ref={(el) => { vm.tabRefs.current[id] = el; }}
                type="button" role="tab" id={`editor-right-tab-${id}`}
                aria-selected={selected} aria-controls="editor-right-tabpanel"
                tabIndex={selected ? 0 : -1} data-motion="tab"
                onClick={() => p.onSelectTab(id)} onKeyDown={(e) => vm.onTabKeyDown(e, index)}
                className={styles.tab}>
                <span>{label}</span>
                {id === "review" && count > 0 ? (
                  <span className={`${styles.badge} ${styles.badgeWarning}`}>{count}</span>
                ) : id === "review" && p.needsRecheck ? (
                  <span className="h-2 w-2 rounded-full bg-warning" aria-label="Texto alterado" />
                ) : id === "versions" && count > 0 ? (
                  <span className={styles.badge}>{count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
      <button type="button" data-motion="icon" onClick={p.onClose}
        aria-label={CLOSE_TITLES[p.activeTab]} title={CLOSE_TITLES[p.activeTab]}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-foreground">
        <PanelRightClose className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
