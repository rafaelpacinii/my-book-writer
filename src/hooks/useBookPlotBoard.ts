import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listBookPlotMetadata, updateChapterPlotMetadata } from "@/lib/api/worldbuilding";
import { listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import { subscribeDataChanges } from "@/lib/data/changes";
import type { CodexEntity } from "@/types/codex";
import type { ChapterPlotMetadata, ChapterPlotStatus, UpdateChapterPlotInput } from "@/types/worldbuilding";

export function useBookPlotBoard(bookId: string, profileId?: string) {
  const version = useRef(0);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [metadata, setMetadata] = useState<ChapterPlotMetadata[]>([]);
  const [entities, setEntities] = useState<CodexEntity[]>([]);
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!bookId || !profileId) return;
    const request = ++version.current;
    setLoadFailed(false);
    try {
      const rows = await listBookPlotMetadata(bookId);
      if (request !== version.current) return;
      const resolved = await resolveCodexScope({ profile_id: profileId, book_id: bookId });
      const scope = resolved.universe_id
        ? { profile_id: resolved.profile_id, universe_id: resolved.universe_id }
        : { profile_id: resolved.profile_id, book_id: resolved.book_id! };
      const list = await listCodexEntities(scope);
      if (request !== version.current) return;
      setMetadata(rows);
      setEntities(list);
      setReady(true);
    } catch {
      if (request === version.current) setLoadFailed(true);
    }
  }, [bookId, profileId]);

  useEffect(() => {
    void load();
    return subscribeDataChanges((change) => {
      if (change === "books" || change === "codex" || change === "restore") void load();
    });
  }, [load]);

  const byChapter = useMemo(
    () => new Map(metadata.map((item) => [item.chapter_id, item])),
    [metadata],
  );
  const entityMap = useMemo(
    () => new Map(entities.map((item) => [item.id, item])),
    [entities],
  );

  const savePlot = useCallback(async (chapterId: string, input: UpdateChapterPlotInput) => {
    setSaving(true);
    setSaveError(undefined);
    try {
      const updated = await updateChapterPlotMetadata(chapterId, input);
      setMetadata((prev) => [...prev.filter((m) => m.chapter_id !== chapterId), updated]);
      setEditingChapterId(null);
      return true;
    } catch {
      setSaveError("Não foi possível salvar a trama. Tente novamente.");
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const quickStatus = useCallback(async (chapterId: string, status: ChapterPlotStatus) => {
    const existing = byChapter.get(chapterId);
    return savePlot(chapterId, {
      plot_status: status,
      plot_act: existing?.plot_act ?? "Ato 1",
      synopsis: existing?.synopsis ?? "",
      pov_entity_id: existing?.pov_entity_id ?? null,
      location_entity_id: existing?.location_entity_id ?? null,
      linked_entity_ids: existing?.linked_entity_ids ?? [],
    });
  }, [byChapter, savePlot]);

  return {
    ready, loadFailed, retry: load, byChapter, entities, entityMap,
    saveError, clearError: () => setSaveError(undefined),
    editingChapterId, setEditingChapterId, isSaving, savePlot, quickStatus,
  };
}
