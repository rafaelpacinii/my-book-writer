import { DiscardChangesModal } from "@/components/books/settings/DiscardChangesModal";
import { useContextualCodexPanelMotion } from "@/hooks/useContextualCodexPanelMotion";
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

interface Props {
  panel: CodexPanelStore;
  overlay: boolean;
  isOpen?: boolean;
  instantExit?: boolean;
}

export function ContextualCodexPanel({ panel, overlay, isOpen = true, instantExit = false }: Props) {
  const vm = useContextualCodexPanelMotion({ panel, isOpen, overlay, instantExit });
  if (!vm.motion.isMounted) {
    return (
      <DiscardChangesModal isOpen={panel.discardPromptOpen}
        onClose={panel.cancelDiscardQuickCreate} onDiscard={panel.confirmDiscardQuickCreate} />
    );
  }
  const isOverlay = vm.motion.effectiveMode === "overlay";
  return (
    <>
      {isOverlay && (
        <div className={styles.scrim} data-panel-scrim="true" data-panel-state={vm.motion.state}
          aria-hidden="true" onClick={panel.closePanel} />
      )}
      <aside id="contextual-codex-panel" ref={vm.ref} aria-label="Códice contextual"
        onKeyDown={vm.onKeyDown} onTransitionEnd={vm.motion.onTransitionEnd}
        {...vm.motion.panelAttrs}
        data-resizing={vm.resizing ? "true" : undefined}
        style={{ width: `${panel.panelWidth}px` }}
        className={`${styles.panel} ${isOverlay ? styles.overlay : ""}`}>
        {!isOverlay && (
          <CodexPanelResizeHandle width={panel.panelWidth}
            onLiveResize={panel.setPanelWidthLocal}
            onCommitResize={panel.saveWidth}
            onResizingChange={vm.setResizing} />
        )}
        <CodexPanelHeader title={vm.title} showBack={panel.panelView !== "list"}
          onBack={vm.leaveToList} onExpand={() => panel.expandToFullCodex()} onClose={panel.closePanel} />
        {panel.panelView === "list" && (
          <>
            <CodexScopePicker panel={panel} open={vm.pickerOpen} onToggle={vm.setPickerOpen} />
            <CodexPanelSearch panel={panel} />
            <CodexPanelList panel={panel} />
            <CodexPanelFooter archived={panel.isArchived} hideCreate={vm.hideCreate}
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
