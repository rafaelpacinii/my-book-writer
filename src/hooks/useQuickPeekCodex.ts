import { useCallback, useEffect, useMemo, useState } from "react";
import { getCodexSheet, listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import { listBookPlotMetadata, updateChapterPlotMetadata } from "@/lib/api/worldbuilding";
import { filterCodex } from "@/utils/codexHub";
import type { CodexEntity, CodexKind, CodexScopeInput, CodexSheet } from "@/types/codex";
import type { ChapterPlotMetadata } from "@/types/worldbuilding";

export function useQuickPeekCodex(bookId: string, chapterId: string, profileId?: string, enabled = false) {
  const [scope, setScope] = useState<CodexScopeInput | null>(null);
  const [entities, setEntities] = useState<CodexEntity[]>([]);
  const [kind, setKind] = useState<CodexKind>("character");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<CodexSheet | null>(null);
  const [plot, setPlot] = useState<ChapterPlotMetadata | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled || !bookId || !profileId) return;
    setLoading(true);
    setError(null);
    try {
      const resolved = await resolveCodexScope({ profile_id: profileId, book_id: bookId });
      const eff: CodexScopeInput = resolved.universe_id
        ? { profile_id: resolved.profile_id, universe_id: resolved.universe_id }
        : { profile_id: resolved.profile_id, book_id: resolved.book_id! };
      const [list, metas] = await Promise.all([
        listCodexEntities(eff),
        listBookPlotMetadata(bookId),
      ]);
      setScope(eff);
      setEntities(list);
      setPlot(metas.find((m) => m.chapter_id === chapterId) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o Códice.");
    } finally {
      setLoading(false);
    }
  }, [enabled, bookId, chapterId, profileId]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!enabled || !scope || !selectedId) {
      setSheet(null);
      return;
    }
    let active = true;
    void getCodexSheet(scope, selectedId)
      .then((loaded) => { if (active) setSheet(loaded); })
      .catch(() => { if (active) setSheet(null); });
    return () => { active = false; };
  }, [enabled, scope, selectedId]);

  const visible = useMemo(() => filterCodex(entities, kind, query), [entities, kind, query]);
  const isLinked = Boolean(selectedId && plot?.linked_entity_ids.includes(selectedId));

  const toggleLinkToChapter = useCallback(async (entityId: string) => {
    const current = plot?.linked_entity_ids ?? [];
    const next = current.includes(entityId)
      ? current.filter((id) => id !== entityId)
      : [...current, entityId];
    const updated = await updateChapterPlotMetadata(chapterId, {
      plot_status: plot?.plot_status ?? "draft",
      plot_act: plot?.plot_act ?? "Ato 1",
      synopsis: plot?.synopsis ?? "",
      pov_entity_id: plot?.pov_entity_id ?? null,
      location_entity_id: plot?.location_entity_id ?? null,
      linked_entity_ids: next,
    });
    setPlot(updated);
  }, [chapterId, plot]);

  return {
    scope, kind, setKind, query, setQuery, visible,
    selectedId, setSelectedId, sheet, isLoading, error, retry: load,
    isLinked, toggleLinkToChapter,
  };
}
