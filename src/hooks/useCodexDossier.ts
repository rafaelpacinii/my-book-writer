import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCodexIdentity } from "@/hooks/useCodexIdentity";
import { useCodexGallery } from "@/hooks/useCodexGallery";
import { useCodexStructure } from "@/hooks/useCodexStructure";
import { useEntityAppearances } from "@/hooks/useEntityAppearances";
import { useCodex } from "@/hooks/useCodex";
import { extractRelationItems, hasFilledFields } from "@/utils/codexDossier";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export type DossierPanel = "none" | "identity" | "gallery" | "appearances" | "relations";

export function useCodexDossier(scope: CodexScopeInput, sheet: CodexSheet, archived: boolean) {
  const identity = useCodexIdentity(scope, sheet.entity);
  const gallery = useCodexGallery(scope, sheet);
  const editor = useCodexStructure(scope, sheet, archived);
  const appearances = useEntityAppearances(scope, sheet.entity.id);
  const catalog = useCodex(scope);

  const [editingFields, setEditingFields] = useState(() => !archived && !hasFilledFields(editor.items));
  const [activePanel, setActivePanel] = useState<DossierPanel>("none");
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  const relations = useMemo(
    () => extractRelationItems(editor.items, catalog.entities),
    [editor.items, catalog.entities],
  );

  const closePanel = useCallback(() => {
    setActivePanel("none");
    requestAnimationFrame(() => openerRef.current?.focus());
  }, []);

  const togglePanel = useCallback((panel: Exclude<DossierPanel, "none">, trigger?: HTMLElement | null) => {
    setActivePanel((current) => {
      if (current === panel) {
        requestAnimationFrame(() => openerRef.current?.focus());
        return "none";
      }
      if (trigger) openerRef.current = trigger;
      return panel;
    });
  }, []);

  const openPanel = useCallback((panel: Exclude<DossierPanel, "none">, trigger?: HTMLElement | null) => {
    if (trigger) openerRef.current = trigger;
    setActivePanel(panel);
  }, []);

  useEffect(() => {
    if (activePanel === "none") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (gallery.removing || editor.dialog || editor.removal || editor.templateOpen) return;
      if (document.querySelector('[role="dialog"], :popover-open, [role="menu"]')) return;
      event.preventDefault();
      closePanel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, closePanel, editor.dialog, editor.removal, editor.templateOpen, gallery.removing]);

  const effectiveEditing = !archived && editingFields;
  return {
    identity, gallery, editor, appearances, catalog, relations,
    editingFields: effectiveEditing,
    setEditingFields,
    toggleEditingFields: () => { if (!archived) setEditingFields((value) => !value); },
    activePanel, togglePanel, openPanel, closePanel,
    summaryExpanded, toggleSummary: () => setSummaryExpanded((value) => !value),
  };
}
export type CodexDossierState = ReturnType<typeof useCodexDossier>;
