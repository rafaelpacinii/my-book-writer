import { useCallback, useEffect, useMemo, useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import {
  createTimelineEvent,
  deleteTimelineEvent,
  listTimelineEvents,
  reorderTimelineEvents,
  updateTimelineEvent,
} from "@/lib/api/worldbuilding";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";
import type { CreateTimelineEventInput, TimelineEvent } from "@/types/worldbuilding";

export function useUniverseTimeline(bookId: string | null, seriesId: string | null, universeId: string | null) {
  const { profile, isLoading: profileLoading } = useProfile();
  const [scope, setScope] = useState<CodexScopeInput | null>(null);
  const [archived, setArchived] = useState(false);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [entities, setEntities] = useState<CodexEntity[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const requestedScope: CodexScopeInput | null = useMemo(() => {
    if (!profile) return null;
    const count = [bookId, seriesId, universeId].filter(v => v !== null).length;
    if (count !== 1) return null;
    if (seriesId) return { profile_id: profile.id, series_id: seriesId };
    if (bookId && !universeId) return { profile_id: profile.id, book_id: bookId };
    if (universeId && !bookId) return { profile_id: profile.id, universe_id: universeId };
    return null;
  }, [profile, bookId, seriesId, universeId]);

  useEffect(() => {
    if (profileLoading) return;
    if (!requestedScope) {
      setError("Escolha um livro, uma série ou um universo na Biblioteca.");
      setScope(null);
      setEvents([]);
      setEntities([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const resolved = await resolveCodexScope(requestedScope);
        const eff = requestedScope;
        const [evList, entList] = await Promise.all([
          listTimelineEvents(eff),
          listCodexEntities(eff),
        ]);
        if (!active) return;
        setScope(eff);
        setArchived(resolved.is_archived);
        setEvents(evList);
        setEntities(entList);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Não foi possível carregar a linha do tempo.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [profileLoading, requestedScope, attempt]);

  const entityMap = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  const saveEvent = useCallback(async (input: CreateTimelineEventInput) => {
    if (!scope) return;
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        const updated = await updateTimelineEvent(scope, editing.id, input);
        setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        setEditing(null);
      } else {
        const created = await createTimelineEvent(scope, input);
        setEvents((prev) => [...prev, created]);
        setCreating(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar o evento.");
    } finally {
      setBusy(false);
    }
  }, [scope, editing]);

  const moveEvent = useCallback(async (index: number, delta: -1 | 1) => {
    if (!scope) return;
    const target = index + delta;
    if (target < 0 || target >= events.length) return;
    const next = [...events];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setBusy(true);
    setError(null);
    try {
      const saved = await reorderTimelineEvents(scope, next.map((e) => e.id));
      setEvents(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível reordenar eventos.");
    } finally {
      setBusy(false);
    }
  }, [scope, events]);

  const removeEvent = useCallback(async (eventId: string) => {
    if (!scope) return;
    setBusy(true);
    try {
      await deleteTimelineEvent(scope, eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir o evento.");
    } finally {
      setBusy(false);
    }
  }, [scope]);

  return {
    scope, archived,
    events, entities, entityMap, isLoading, error, retry: () => setAttempt((n) => n + 1),
    creating, setCreating, editing, setEditing, busy, saveEvent, moveEvent, removeEvent,
  };
}
