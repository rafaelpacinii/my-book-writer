import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCodexIdentity } from "@/hooks/useCodexIdentity";
import { useCodexGallery } from "@/hooks/useCodexGallery";
import { useCodexStructure } from "@/hooks/useCodexStructure";
import { useEntityAppearances } from "@/hooks/useEntityAppearances";
import { useCodex } from "@/hooks/useCodex";
import { extractRelationItems } from "@/utils/codexDossier";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export type DossierPanel = "none" | "identity" | "gallery" | "appearances" | "relations";

export function useCodexDossier(scope: CodexScopeInput, sheet: CodexSheet, archived: boolean) {
  const identity = useCodexIdentity(scope, sheet.entity);
  const gallery = useCodexGallery(scope, sheet);
  const editor = useCodexStructure(scope, sheet, archived);
  const appearances = useEntityAppearances(scope, sheet.entity.id);
  const catalog = useCodex(scope);

  // Fase 14: toda ficha (nova ou antiga vazia) abre SEMPRE em modo de leitura.
  const [editingFields, setEditingFields] = useState(false);
  const [showEmptyCategories, setShowEmptyCategories] = useState(false);
  const [confirmCancelEdit, setConfirmCancelEdit] = useState(false);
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

  const requestExitEditing = useCallback(() => {
    if (editor.dirty) {
      setConfirmCancelEdit(true);
      return;
    }
    setEditingFields(false);
  }, [editor.dirty]);

  const confirmDiscardEdit = useCallback(() => {
    setConfirmCancelEdit(false);
    editor.askRemove({ kind: "reset" });
    setEditingFields(false);
  }, [editor]);

  const saveAndExitEditing = useCallback(async () => {
    const ok = await editor.save();
    if (ok) setEditingFields(false);
  }, [editor]);

  const toggleEditingFields = useCallback(() => {
    if (archived) return;
    if (editingFields) requestExitEditing();
    else setEditingFields(true);
  }, [archived, editingFields, requestExitEditing]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (gallery.removing || editor.dialog || editor.removal || editor.templateOpen || confirmCancelEdit) return;
      if (document.querySelector('[role="dialog"], :popover-open, [role="menu"]')) return;
      if (activePanel !== "none") {
        event.preventDefault();
        closePanel();
        return;
      }
      if (editingFields && !archived) {
        event.preventDefault();
        requestExitEditing();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, archived, closePanel, confirmCancelEdit, editingFields, editor.dialog, editor.removal, editor.templateOpen, gallery.removing, requestExitEditing]);

  const effectiveEditing = !archived && editingFields;
  return {
    identity, gallery, editor, appearances, catalog, relations,
    editingFields: effectiveEditing,
    setEditingFields,
    toggleEditingFields,
    requestExitEditing,
    confirmCancelEdit,
    closeCancelEdit: () => setConfirmCancelEdit(false),
    confirmDiscardEdit,
    saveAndExitEditing,
    showEmptyCategories,
    toggleEmptyCategories: () => setShowEmptyCategories((v) => !v),
    activePanel, togglePanel, openPanel, closePanel,
    summaryExpanded, toggleSummary: () => setSummaryExpanded((value) => !value),
  };
}
export type CodexDossierState = ReturnType<typeof useCodexDossier>;
