import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCodexContexts } from "@/hooks/useCodex";
import { listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import {
  createTimelineEvent,
  deleteTimelineEvent,
  listTimelineEvents,
  reorderTimelineEvents,
  updateTimelineEvent,
} from "@/lib/api/worldbuilding";
import { contextKey, contextScope, codexTimelineHref } from "@/utils/codexHub";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";
import type { CreateTimelineEventInput, TimelineEvent } from "@/types/worldbuilding";

export function useUniverseTimeline(bookId: string | null, universeId: string | null) {
  const navigate = useNavigate();
  const { profile, isLoading: profileLoading } = useProfile();
  const { contexts, isLoading: contextsLoading } = useCodexContexts(profile?.id);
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
    if (bookId && !universeId) return { profile_id: profile.id, book_id: bookId };
    if (universeId && !bookId) return { profile_id: profile.id, universe_id: universeId };
    const fallback = contexts.find((c) => !c.is_archived) ?? contexts[0];
    return fallback ? contextScope(profile.id, fallback) : null;
  }, [profile, bookId, universeId, contexts]);

  useEffect(() => {
    if (profileLoading || contextsLoading) return;
    if (!requestedScope) {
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
        const eff: CodexScopeInput = resolved.universe_id
          ? { profile_id: resolved.profile_id, universe_id: resolved.universe_id }
          : { profile_id: resolved.profile_id, book_id: resolved.book_id! };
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
  }, [profileLoading, contextsLoading, requestedScope, attempt]);

  const activeContext = useMemo(
    () => contexts.find((c) => c.id === (scope?.universe_id ?? scope?.book_id)) ?? null,
    [contexts, scope],
  );

  const entityMap = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  const chooseContext = (key: string) => {
    const next = contexts.find((c) => contextKey(c) === key);
    if (!next || !profile) return;
    void navigate(codexTimelineHref(contextScope(profile.id, next)));
  };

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
    setEvents(next);
    try {
      const saved = await reorderTimelineEvents(scope, next.map((e) => e.id));
      setEvents(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível reordenar eventos.");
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
    scope, archived, contexts, activeContext, chooseContext,
    events, entities, entityMap, isLoading, error, retry: () => setAttempt((n) => n + 1),
    creating, setCreating, editing, setEditing, busy, saveEvent, moveEvent, removeEvent,
  };
}
