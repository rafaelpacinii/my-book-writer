import { useLayoutEffect, useRef, useState } from "react";
import { DiscardChangesModal } from "@/components/books/settings/DiscardChangesModal";
import { CodexPanelHeader } from "./CodexPanelHeader";
import { CodexPanelResizeHandle } from "./CodexPanelResizeHandle";
import { CodexScopePicker } from "./CodexScopePicker";
import { CodexPanelSearch } from "./CodexPanelSearch";
import { CodexPanelList } from "./CodexPanelList";
import { CodexPanelDetail } from "./CodexPanelDetail";
import { CodexPanelQuickCreate } from "./CodexPanelQuickCreate";
import { CodexPanelFooter } from "./CodexPanelFooter";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function ContextualCodexPanel({ panel, overlay }: { panel: CodexPanelStore; overlay: boolean }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const sel = panel.panelView === "list" ? 'input[type="search"]'
      : panel.panelView === "create" ? "input" : "[data-codex-back]";
    ref.current?.querySelector<HTMLElement>(sel)?.focus();
  }, [panel.panelView, panel.selectedEntityId]);

  const leaveToList = () => panel.requestLeaveQuickCreate(() => {
    panel.setQuickCreatePrefill(null);
    panel.setPanelView("list");
    panel.setSelectedEntityId(null);
  });
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented || e.nativeEvent.isComposing || panel.discardPromptOpen) return;
    e.preventDefault();
    e.stopPropagation();
    if (pickerOpen) return setPickerOpen(false);
    if (panel.panelView !== "list") return leaveToList();
    if (panel.query) return panel.setQuery("");
    panel.closePanel();
  }

  const title = panel.panelView === "create" ? "Nova ficha rápida" : panel.panelView === "detail" ? "Ficha" : "Códice";
  const hideCreate = panel.panelView === "list" && !panel.isLoading && !panel.error
    && panel.items.length === 0 && !panel.hasAnyFilter
    && (panel.tree?.root.entity_count ?? 0) === 0 && !panel.isArchived;

  return (
    <>
      {overlay && <div className={styles.scrim} aria-hidden="true" onClick={panel.closePanel} />}
      <aside id="contextual-codex-panel" ref={ref} aria-label="Códice contextual"
        onKeyDown={onKeyDown} style={{ width: `${panel.panelWidth}px` }}
        className={`${styles.panel} ${overlay ? styles.overlay : ""}`}>
        {!overlay && <CodexPanelResizeHandle width={panel.panelWidth} onResize={panel.saveWidth} />}
        <CodexPanelHeader title={title} showBack={panel.panelView !== "list"}
          onBack={leaveToList} onExpand={() => panel.expandToFullCodex()} onClose={panel.closePanel} />
        {panel.panelView === "list" && (
          <>
            <CodexScopePicker panel={panel} open={pickerOpen} onToggle={setPickerOpen} />
            <CodexPanelSearch panel={panel} />
            <CodexPanelList panel={panel} />
            <CodexPanelFooter archived={panel.isArchived} hideCreate={hideCreate}
              onCreate={() => panel.openQuickCreate(null)} onExpand={() => panel.expandToFullCodex()} />
          </>
        )}
        {panel.panelView === "detail" && <CodexPanelDetail panel={panel} />}
        {panel.panelView === "create" && <CodexPanelQuickCreate panel={panel} />}
      </aside>
      <DiscardChangesModal isOpen={panel.discardPromptOpen}
        onClose={panel.cancelDiscardQuickCreate} onDiscard={panel.confirmDiscardQuickCreate} />
    </>
  );
}
