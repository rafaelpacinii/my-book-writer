import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { useOverlayFocusTrap } from "@/hooks/useOverlayFocusTrap";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";

export function useContextualCodexPanelMotion(options: {
  panel: CodexPanelStore;
  isOpen: boolean;
  overlay: boolean;
  side?: "left" | "right";
  instantExit?: boolean;
}) {
  const { panel, isOpen, overlay, side = "right", instantExit = false } = options;
  const { pathname } = useLocation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [resizing, setResizing] = useState(false);
  const ref = useRef<HTMLElement>(null);

  const motion = useSidePanelMotion({
    isOpen,
    side,
    mode: overlay ? "overlay" : "fixed",
    routeKey: pathname,
    instantExit,
  });

  useOverlayFocusTrap(isOpen && motion.effectiveMode === "overlay", ref, { restoreFocus: false });

  useEffect(() => {
    if (!isOpen) {
      setPickerOpen(false);
      setResizing(false);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const sel = panel.needsProjectChoice || panel.panelView === "list" ? 'input[type="search"]'
      : panel.panelView === "create" ? "input" : "[data-codex-back]";
    ref.current?.querySelector<HTMLElement>(sel)?.focus();
  }, [isOpen, panel.needsProjectChoice, panel.panelView, panel.selectedEntityId]);

  const leaveToList = () => panel.requestLeaveQuickCreate(() => {
    panel.setQuickCreatePrefill(null);
    panel.setPanelView("list");
    panel.setSelectedEntityId(null);
  });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || e.defaultPrevented || e.nativeEvent.isComposing || panel.discardPromptOpen) return;
    if (resizing) return;
    e.preventDefault();
    e.stopPropagation();
    if (pickerOpen) return setPickerOpen(false);
    if (panel.needsProjectChoice) return panel.closePanel();
    if (panel.panelView !== "list") return leaveToList();
    if (panel.query) return panel.setQuery("");
    panel.closePanel();
  };

  const title = panel.panelView === "create" ? "Nova ficha rápida" : panel.panelView === "detail" ? "Ficha" : "Códice";
  const hideCreate = panel.panelView === "list" && !panel.isLoading && !panel.error
    && panel.items.length === 0 && !panel.hasAnyFilter
    && (panel.tree?.root.entity_count ?? 0) === 0 && !panel.isArchived;

  return {
    ref,
    motion,
    pickerOpen,
    setPickerOpen,
    resizing,
    setResizing,
    leaveToList,
    onKeyDown,
    title,
    hideCreate,
  };
}
