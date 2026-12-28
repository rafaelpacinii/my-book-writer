import { useMemo, useState } from "react";
import { quickCreateCodexEntity } from "@/lib/api/codex";
import { findCodexHomonyms } from "@/utils/codexContextualSearch";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import type { CodexKind } from "@/types/codex";

export function useQuickCreateCodex(panel: CodexPanelStore) {
  const prefill = panel.quickCreatePrefill;
  const [name, setName] = useState(prefill?.name ?? "");
  const [summary, setSummary] = useState(prefill?.summary ?? "");
  const [kind, setKind] = useState<CodexKind>(prefill?.kind ?? "character");
  const [associateWork, setAssociateWork] = useState(Boolean(panel.activeProject && panel.activeProject.kind !== "universe"));
  const [linkChapter, setLinkChapter] = useState(Boolean(panel.activeProject?.chapterId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const homonyms = useMemo(
    () => findCodexHomonyms(panel.items.map((i) => i.entity), name),
    [panel.items, name],
  );
  const cancel = () => {
    panel.setQuickCreatePrefill(null);
    panel.setPanelView("list");
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!panel.scopeInput || !name.trim() || busy) return;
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
      });
      panel.setQuickCreatePrefill(null);
      panel.refresh();
      panel.openEntityDetail(created.entity.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar a ficha.");
    } finally {
      setBusy(false);
    }
  }

  return {
    name, setName, summary, setSummary, kind, setKind,
    associateWork, setAssociateWork, linkChapter, setLinkChapter,
    busy, error, homonyms, cancel, submit,
  };
}
