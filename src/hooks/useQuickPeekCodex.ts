import { useCallback, useEffect, useMemo, useState } from "react";
import { getCodexSheet, listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import { listBookPlotMetadata, updateChapterPlotMetadata } from "@/lib/api/worldbuilding";
import { filterCodex } from "@/utils/codexHub";
import type { CodexEntity, CodexKind, CodexScopeInput, CodexSheet } from "@/types/codex";
import type { ChapterPlotMetadata } from "@/types/worldbuilding";

export function useQuickPeekCodex(bookId: string, chapterId: string, profileId?: string) {
  const [scope, setScope] = useState<CodexScopeInput | null>(null);
  const [entities, setEntities] = useState<CodexEntity[]>([]);
  const [kind, setKind] = useState<CodexKind>("character");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<CodexSheet | null>(null);
  const [plot, setPlot] = useState<ChapterPlotMetadata | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!bookId || !profileId) return;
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
        if (!active) return;
        setScope(eff);
        setEntities(list);
        setPlot(metas.find((m) => m.chapter_id === chapterId) ?? null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Não foi possível carregar o Códice.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [bookId, chapterId, profileId, attempt]);

  useEffect(() => {
    setLinkError(false);
    if (!scope || !selectedId) {
      setSheet(null);
      return;
    }
    let active = true;
    setLoading(true);
    void getCodexSheet(scope, selectedId)
      .then((loaded) => { if (active) setSheet(loaded); })
      .catch(() => {
        if (!active) return;
        setError("Não foi possível abrir a ficha.");
        setSelectedId(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope, selectedId]);

  const visible = useMemo(() => filterCodex(entities, kind, query), [entities, kind, query]);
  const isLinked = Boolean(selectedId && plot?.linked_entity_ids.includes(selectedId));

  const toggleLinkToChapter = useCallback(async () => {
    if (!selectedId || busy) return;
    const entityId = selectedId;
    setBusy(true);
    setLinkError(false);
    try {
      const latest = await listBookPlotMetadata(bookId);
      const metadata = latest.find(row => row.chapter_id === chapterId);
      const current = metadata?.linked_entity_ids ?? [];
      const next = current.includes(entityId)
        ? current.filter((id) => id !== entityId)
        : [...current, entityId];
      const updated = await updateChapterPlotMetadata(chapterId, {
        plot_status: metadata?.plot_status ?? "draft",
        plot_act: metadata?.plot_act ?? "Ato 1",
        synopsis: metadata?.synopsis ?? "",
        pov_entity_id: metadata?.pov_entity_id ?? null,
        location_entity_id: metadata?.location_entity_id ?? null,
        linked_entity_ids: next,
      });
      setPlot(updated);
    } catch {
      setLinkError(true);
    } finally {
      setBusy(false);
    }
  }, [bookId, chapterId, selectedId, busy]);

  return {
    scope, kind, setKind, query, setQuery, visible,
    selectedId, setSelectedId, sheet, isLoading, error, retry: () => setAttempt(n => n + 1),
    isLinked, busy, linkError, toggleLinkToChapter,
  };
}
