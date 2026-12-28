import { useLayoutEffect, useRef, useState } from "react";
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
    const selector = panel.panelView === "list" ? 'input[type="search"]'
      : panel.panelView === "create" ? "input" : "[data-codex-back]";
    ref.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [panel.panelView, panel.selectedEntityId]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    if (pickerOpen) { setPickerOpen(false); return; }
    if (panel.panelView === "detail" || panel.panelView === "create") {
      panel.setPanelView("list");
      panel.setSelectedEntityId(null);
      return;
    }
    if (panel.query) { panel.setQuery(""); return; }
    panel.closePanel();
  }

  const title = panel.panelView === "create" ? "Nova ficha rápida"
    : panel.panelView === "detail" ? "Ficha" : "Códice";

  return (
    <>
      {overlay && <div className={styles.scrim} aria-hidden="true" onClick={panel.closePanel} />}
      <aside id="contextual-codex-panel" ref={ref} aria-label="Códice contextual"
        onKeyDown={onKeyDown} style={{ width: `${panel.panelWidth}px` }}
        className={`${styles.panel} ${overlay ? styles.overlay : ""}`}>
        {!overlay && <CodexPanelResizeHandle width={panel.panelWidth} onResize={panel.saveWidth} />}
        <CodexPanelHeader title={title} showBack={panel.panelView !== "list"}
          onBack={() => { panel.setPanelView("list"); panel.setSelectedEntityId(null); }}
          onExpand={() => panel.expandToFullCodex()} onClose={panel.closePanel} />
        {panel.panelView === "list" && (
          <>
            <CodexScopePicker panel={panel} open={pickerOpen} onToggle={setPickerOpen} />
            <CodexPanelSearch panel={panel} />
            <CodexPanelList panel={panel} />
            <CodexPanelFooter archived={panel.isArchived}
              onCreate={() => panel.openQuickCreate(null)} onExpand={() => panel.expandToFullCodex()} />
          </>
        )}
        {panel.panelView === "detail" && <CodexPanelDetail panel={panel} />}
        {panel.panelView === "create" && <CodexPanelQuickCreate panel={panel} />}
      </aside>
    </>
  );
}
