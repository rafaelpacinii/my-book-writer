import { useRef } from "react";
import { useLocation } from "react-router";
import { X } from "lucide-react";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { useOverlayFocusTrap } from "@/hooks/useOverlayFocusTrap";
import { CodexDocVersionControls } from "./CodexDocVersionControls";
import { CodexDocDiffView } from "./CodexDocDiffView";
import { CodexDocVersionList } from "./CodexDocVersionList";
import type { CodexDocumentEditorState } from "@/hooks/useCodexDocumentEditor";
import styles from "@/components/books/editor/review/review.module.css";

export function CodexDocVersionPanel({ ed, overlay = false }: { ed: CodexDocumentEditorState; overlay?: boolean }) {
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const motion = useSidePanelMotion({ isOpen: ed.historyOpen, side: "right", mode: overlay ? "overlay" : "fixed", routeKey: pathname });
  useOverlayFocusTrap(ed.historyOpen && motion.effectiveMode === "overlay", ref, {
    fallbackFocus: () => document.querySelector<HTMLElement>("#main-content")?.focus(),
  });
  if (!motion.isMounted) return null;
  const isOverlay = motion.effectiveMode === "overlay";
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (document.querySelector('[role="dialog"]')) return;
    event.preventDefault();
    if (ed.selectedVersion) ed.setSelectedVersion(null);
    else ed.setHistoryOpen(false);
  };
  return (
    <>
      {isOverlay && (
        <div className={styles.scrim} data-panel-scrim="true" data-panel-state={motion.state}
          aria-hidden="true" onClick={() => ed.setHistoryOpen(false)} />
      )}
      <aside ref={ref} aria-label="Histórico do documento" onKeyDown={handleKeyDown}
        onTransitionEnd={motion.onTransitionEnd} {...motion.panelAttrs}
        className={`${styles.drawer} ${isOverlay ? styles.overlay : ""}`}>
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-bold text-foreground">Histórico de versões</h2>
          <button type="button" onClick={() => ed.setHistoryOpen(false)} aria-label="Fechar histórico"
            className="cursor-pointer rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          <CodexDocVersionControls ed={ed} />
          {ed.historyError && <p role="alert" className="rounded-lg bg-danger-soft p-2.5 text-xs text-danger">{ed.historyError}</p>}
          {ed.selectedVersion && (
            <CodexDocDiffView version={ed.selectedVersion} diffParts={ed.diffParts} archived={ed.archived} busy={ed.busyVersion}
              onRestore={(id) => void ed.restoreVersion(id)} onDelete={(id) => void ed.deleteVersion(id)} onClose={() => ed.setSelectedVersion(null)} />
          )}
          <CodexDocVersionList versions={ed.versions} selectedId={ed.selectedVersion?.id ?? null} onSelect={(id) => void ed.selectVersion(id)} />
        </div>
      </aside>
    </>
  );
}
