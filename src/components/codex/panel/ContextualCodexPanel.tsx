import { DiscardChangesModal } from "@/components/books/settings/DiscardChangesModal";
import { useContextualCodexPanelMotion } from "@/hooks/useContextualCodexPanelMotion";
import { CodexPanelHeader } from "./CodexPanelHeader";
import { CodexPanelResizeHandle } from "./CodexPanelResizeHandle";
import { CodexPanelProjectPicker } from "./CodexPanelProjectPicker";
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
  side?: "left" | "right";
  isOpen?: boolean;
  instantExit?: boolean;
  inertBehindOverlay?: boolean;
}

export function ContextualCodexPanel({
  panel, overlay, side = "right", isOpen = true, instantExit = false, inertBehindOverlay = false,
}: Props) {
  const vm = useContextualCodexPanelMotion({ panel, isOpen, overlay, side, instantExit });
  if (!vm.motion.isMounted) {
    return <DiscardChangesModal isOpen={panel.discardPromptOpen} onClose={panel.cancelDiscardQuickCreate} onDiscard={panel.confirmDiscardQuickCreate} />;
  }
  const isOverlay = vm.motion.effectiveMode === "overlay";
  const panelClass = `${styles.panel} ${side === "left" ? styles.panelLeft : ""} ${isOverlay ? `${styles.overlay} ${side === "left" ? styles.overlayLeft : ""}` : ""}`;
  return (
    <>
      {isOverlay && <div className={styles.scrim} data-panel-scrim="true" data-panel-state={vm.motion.state} aria-hidden="true" onClick={panel.closePanel} />}
      <aside id="contextual-codex-panel" ref={vm.ref} aria-label="Códice contextual" onKeyDown={vm.onKeyDown} onTransitionEnd={vm.motion.onTransitionEnd}
        {...vm.motion.panelAttrs} inert={inertBehindOverlay ? true : vm.motion.panelAttrs.inert}
        data-resizing={vm.resizing ? "true" : undefined} style={{ width: `${panel.panelWidth}px` }} className={panelClass}>
        {!isOverlay && <CodexPanelResizeHandle width={panel.panelWidth} side={side} onLiveResize={panel.setPanelWidthLocal} onCommitResize={panel.saveWidth} onResizingChange={vm.setResizing} />}
        <CodexPanelHeader title={panel.needsProjectChoice ? "Códice" : vm.title} showBack={!panel.needsProjectChoice && panel.panelView !== "list"}
          onBack={vm.leaveToList} onExpand={panel.needsProjectChoice ? undefined : () => panel.expandToFullCodex()} onClose={panel.closePanel} />
        {panel.needsProjectChoice ? <CodexPanelProjectPicker panel={panel} /> : panel.panelView === "list" ? (
          <>
            <CodexScopePicker panel={panel} open={vm.pickerOpen} onToggle={vm.setPickerOpen} />
            <CodexPanelSearch panel={panel} />
            <CodexPanelList panel={panel} />
            <CodexPanelFooter archived={panel.isArchived} hideCreate={vm.hideCreate} onCreate={() => panel.openQuickCreate(null)} onExpand={() => panel.expandToFullCodex()} />
          </>
        ) : panel.panelView === "detail" ? <CodexPanelDetail panel={panel} /> : <CodexPanelQuickCreate panel={panel} />}
      </aside>
      <DiscardChangesModal isOpen={panel.discardPromptOpen} onClose={panel.cancelDiscardQuickCreate} onDiscard={panel.confirmDiscardQuickCreate} />
    </>
  );
}
