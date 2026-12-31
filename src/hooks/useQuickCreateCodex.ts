import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCodexTemplates } from "@/hooks/useCodex";
import { listContextualCodexEntities, quickCreateCodexEntity } from "@/lib/api/codex";
import { findCodexHomonyms } from "@/utils/codexContextualSearch";
import { uuidV7 } from "@/utils/uuidV7";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import type { CodexEntity, CodexKind } from "@/types/codex";

export function useQuickCreateCodex(panel: CodexPanelStore) {
  const prefill = panel.quickCreatePrefill;
  const initialName = prefill?.name ?? "";
  const initialSummary = prefill?.summary ?? "";
  const initialKind: CodexKind = prefill?.kind ?? "character";
  const initialTypeId = useMemo(
    () => panel.types.find((t) => t.slug === initialKind)?.id ?? panel.types.find((t) => t.family === initialKind)?.id ?? "",
    [panel.types, initialKind],
  );
  const initialAssociateWork = Boolean(panel.activeProject && panel.activeProject.kind !== "universe");
  const initialLinkChapter = Boolean(panel.activeProject?.chapterId);

  const [name, setName] = useState(initialName);
  const [summary, setSummary] = useState(initialSummary);
  const [kind, setKind] = useState<CodexKind>(initialKind);
  const [entityTypeId, setEntityTypeId] = useState<string>(initialTypeId);
  const [templateId, setTemplateId] = useState<string>("");
  const [associateWork, setAssociateWork] = useState(initialAssociateWork);
  const [linkChapter, setLinkChapter] = useState(initialLinkChapter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [homonyms, setHomonyms] = useState<Pick<CodexEntity, "id" | "name">[]>([]);

  const { templates } = useCodexTemplates(panel.profileId ?? undefined);
  const compatibleTemplates = useMemo(() => templates.filter((t) => t.kind === kind), [templates, kind]);

  useEffect(() => {
    if (!entityTypeId && initialTypeId) setEntityTypeId(initialTypeId);
  }, [entityTypeId, initialTypeId]);

  const selectType = useCallback((nextTypeId: string) => {
    setEntityTypeId(nextTypeId);
    const resolved = panel.types.find((t) => t.id === nextTypeId);
    if (resolved) {
      setKind(resolved.family);
      setTemplateId("");
    }
  }, [panel.types]);

  const requestIdRef = useRef<string>(uuidV7());
  const submittingRef = useRef(false);
  const homonymSeqRef = useRef(0);

  const dirty = name.trim().length > 0
    || summary.trim().length > 0
    || kind !== initialKind
    || (Boolean(initialTypeId) && Boolean(entityTypeId) && entityTypeId !== initialTypeId)
    || Boolean(templateId)
    || associateWork !== initialAssociateWork
    || linkChapter !== initialLinkChapter;

  const resetDraft = useCallback(() => {
    setName("");
    setSummary("");
    setKind("character");
    setEntityTypeId(panel.types.find((t) => t.slug === "character")?.id ?? "");
    setTemplateId("");
    setAssociateWork(Boolean(panel.activeProject && panel.activeProject.kind !== "universe"));
    setLinkChapter(Boolean(panel.activeProject?.chapterId));
    setError(null);
    setHomonyms([]);
    requestIdRef.current = uuidV7();
    submittingRef.current = false;
  }, [panel.activeProject, panel.types]);

  const { setQuickCreateDirty, setQuickCreateBusy, registerQuickCreateReset } = panel;
  useEffect(() => { setQuickCreateDirty(dirty); }, [dirty, setQuickCreateDirty]);
  useEffect(() => { setQuickCreateBusy(busy); }, [busy, setQuickCreateBusy]);
  useEffect(() => {
    registerQuickCreateReset(resetDraft);
    return () => {
      registerQuickCreateReset(null);
      setQuickCreateDirty(false);
      setQuickCreateBusy(false);
    };
  }, [resetDraft, registerQuickCreateReset, setQuickCreateDirty, setQuickCreateBusy]);

  useEffect(() => {
    const trimmed = name.trim();
    if (!panel.scopeInput || trimmed.length < 2) { setHomonyms([]); return; }
    const seq = ++homonymSeqRef.current;
    const scope = panel.scopeInput;
    const timer = setTimeout(() => {
      void listContextualCodexEntities({ scope, query: trimmed, limit: 25, offset: 0 })
        .then((res) => { if (seq === homonymSeqRef.current) setHomonyms(findCodexHomonyms(res.items.map((i) => i.entity), trimmed)); })
        .catch(() => { if (seq === homonymSeqRef.current) setHomonyms([]); });
    }, 120);
    return () => clearTimeout(timer);
  }, [panel.scopeInput, name]);

  const cancel = () => {
    panel.requestLeaveQuickCreate(() => {
      resetDraft();
      panel.setQuickCreatePrefill(null);
      panel.setPanelView("list");
    });
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!panel.scopeInput || !name.trim() || busy || submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const created = await quickCreateCodexEntity({
        scope: panel.scopeInput,
        name: name.trim(),
        kind,
        entity_type_id: entityTypeId || null,
        template_id: templateId || null,
        summary: summary.trim() || null,
        associate_book_id: associateWork && panel.activeProject?.kind === "book" ? panel.activeProject.id : null,
        associate_series_id: associateWork && panel.activeProject?.kind === "series" ? panel.activeProject.id : null,
        link_chapter_id: linkChapter && panel.activeProject?.chapterId ? panel.activeProject.chapterId : null,
        client_request_id: requestIdRef.current,
      });
      requestIdRef.current = uuidV7();
      panel.setQuickCreateDirty(false);
      panel.setQuickCreatePrefill(null);
      panel.refresh();
      panel.openEntityDetail(created.entity.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar a ficha.");
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  }

  return {
    name, setName, summary, setSummary, kind, setKind,
    entityTypeId, selectType, templateId, setTemplateId, compatibleTemplates,
    associateWork, setAssociateWork, linkChapter, setLinkChapter,
    busy, error, homonyms, cancel, submit,
  };
}
