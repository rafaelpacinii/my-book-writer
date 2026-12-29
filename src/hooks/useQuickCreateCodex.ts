import { useCallback, useEffect, useRef, useState } from "react";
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
  const initialAssociateWork = Boolean(panel.activeProject && panel.activeProject.kind !== "universe");
  const initialLinkChapter = Boolean(panel.activeProject?.chapterId);

  const [name, setName] = useState(initialName);
  const [summary, setSummary] = useState(initialSummary);
  const [kind, setKind] = useState<CodexKind>(initialKind);
  const [associateWork, setAssociateWork] = useState(initialAssociateWork);
  const [linkChapter, setLinkChapter] = useState(initialLinkChapter);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [homonyms, setHomonyms] = useState<Pick<CodexEntity, "id" | "name">[]>([]);

  const requestIdRef = useRef<string>(uuidV7());
  const submittingRef = useRef(false);
  const homonymSeqRef = useRef(0);

  const dirty = name.trim().length > 0
    || summary.trim().length > 0
    || kind !== initialKind
    || associateWork !== initialAssociateWork
    || linkChapter !== initialLinkChapter;

  const resetDraft = useCallback(() => {
    setName("");
    setSummary("");
    setKind("character");
    setAssociateWork(Boolean(panel.activeProject && panel.activeProject.kind !== "universe"));
    setLinkChapter(Boolean(panel.activeProject?.chapterId));
    setError(null);
    setHomonyms([]);
    requestIdRef.current = uuidV7();
    submittingRef.current = false;
  }, [panel.activeProject]);

  const { setQuickCreateDirty, setQuickCreateBusy, registerQuickCreateReset } = panel;

  useEffect(() => {
    setQuickCreateDirty(dirty);
  }, [dirty, setQuickCreateDirty]);

  useEffect(() => {
    setQuickCreateBusy(busy);
  }, [busy, setQuickCreateBusy]);

  useEffect(() => {
    registerQuickCreateReset(resetDraft);
    return () => {
      registerQuickCreateReset(null);
      setQuickCreateDirty(false);
      setQuickCreateBusy(false);
    };
  }, [resetDraft, registerQuickCreateReset, setQuickCreateDirty, setQuickCreateBusy]);

  // Query full corpus for homonyms so matches beyond page 1 (e.g. > 500) are detected.
  useEffect(() => {
    const trimmed = name.trim();
    if (!panel.scopeInput || trimmed.length < 2) {
      setHomonyms([]);
      return;
    }
    const seq = ++homonymSeqRef.current;
    const scope = panel.scopeInput;
    const timer = setTimeout(() => {
      void listContextualCodexEntities({
        scope,
        query: trimmed,
        limit: 25,
        offset: 0,
      })
        .then((res) => {
          if (seq !== homonymSeqRef.current) return;
          setHomonyms(findCodexHomonyms(res.items.map((i) => i.entity), trimmed));
        })
        .catch(() => {
          if (seq === homonymSeqRef.current) setHomonyms([]);
        });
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
    associateWork, setAssociateWork, linkChapter, setLinkChapter,
    busy, error, homonyms, cancel, submit,
  };
}
