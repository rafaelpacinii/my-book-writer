import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listContextualCodexEntities, listRecentCodexViews } from "@/lib/api/codex";
import type {
  CodexProjectKind,
  CodexScope,
  CodexScopeInput,
  ContextualCodexEntity,
} from "@/types/codex";

export const CODEX_PANEL_PAGE_SIZE = 50;

export interface CodexPanelSearchArgs {
  scopeInput: CodexScopeInput | null;
  profileId: string | null;
  enabled: boolean;
  coverageKind: CodexProjectKind | null;
  coverageId: string | null;
  chapterId: string | null;
  query: string;
  entityTypeFilter: string;
  favoritesOnly: boolean;
  statusFilter: string;
  version: number;
}

function mergeUnique(prev: ContextualCodexEntity[], next: ContextualCodexEntity[]): ContextualCodexEntity[] {
  const seen = new Set(prev.map((i) => i.entity.id));
  const out = [...prev];
  for (const item of next) {
    if (seen.has(item.entity.id)) continue;
    seen.add(item.entity.id);
    out.push(item);
  }
  return out;
}

export function useCodexPanelSearch(args: CodexPanelSearchArgs) {
  const {
    scopeInput, profileId, enabled, coverageKind, coverageId,
    chapterId, query, entityTypeFilter, favoritesOnly, statusFilter, version,
  } = args;
  const trimmedQuery = query.trim();
  const normalizedType = entityTypeFilter === "all" ? null : entityTypeFilter;
  const normalizedStatus = statusFilter.trim() || null;
  const hasAnyFilter = Boolean(trimmedQuery || normalizedType || favoritesOnly || normalizedStatus);

  const scopeKey = scopeInput
    ? `${scopeInput.profile_id}|${scopeInput.book_id ?? ""}|${scopeInput.series_id ?? ""}|${scopeInput.universe_id ?? ""}`
    : "";
  const queryKey = JSON.stringify([
    scopeKey, coverageKind, coverageId, chapterId, trimmedQuery, normalizedType, favoritesOnly, normalizedStatus, version,
  ]);

  const [items, setItems] = useState<ContextualCodexEntity[]>([]);
  const [favorites, setFavorites] = useState<ContextualCodexEntity[]>([]);
  const [recentItems, setRecentItems] = useState<ContextualCodexEntity[]>([]);
  const [owner, setOwner] = useState<CodexScope | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seqRef = useRef(0);
  const activeKeyRef = useRef("");
  const lastProfileRef = useRef<string | null>(profileId);

  const clearAll = useCallback(() => {
    seqRef.current += 1;
    setItems([]);
    setFavorites([]);
    setRecentItems([]);
    setOwner(null);
    setTotalCount(0);
    setError(null);
    setHasLoaded(false);
    setIsLoading(false);
    setIsLoadingMore(false);
  }, []);

  useEffect(() => {
    if (lastProfileRef.current !== profileId) {
      lastProfileRef.current = profileId;
      clearAll();
    }
  }, [profileId, clearAll]);

  useEffect(() => {
    if (!scopeInput || !enabled) {
      if (!scopeInput) clearAll();
      return;
    }
    const seq = ++seqRef.current;
    activeKeyRef.current = queryKey;
    setIsLoading(true);
    setIsLoadingMore(false);
    setError(null);

    const baseInput = {
      scope: scopeInput,
      coverage_kind: coverageKind,
      coverage_id: coverageId,
      chapter_id: chapterId,
    };

    const primaryPromise = listContextualCodexEntities({
      ...baseInput,
      query: trimmedQuery || null,
      entity_type_id: normalizedType,
      favorites_only: favoritesOnly || null,
      status: normalizedStatus,
      offset: 0,
      limit: CODEX_PANEL_PAGE_SIZE,
    });

    const favPromise = hasAnyFilter
      ? Promise.resolve(null)
      : listContextualCodexEntities({ ...baseInput, favorites_only: true, offset: 0, limit: 8 }).catch(() => null);

    const recentPromise = hasAnyFilter
      ? Promise.resolve([])
      : listRecentCodexViews(scopeInput, 8)
        .then(async (views) => {
          const ids = views.map((v) => v.entity_id);
          if (ids.length === 0) return [];
          const order = new Map(views.map((v, i) => [v.entity_id, i]));
          const res = await listContextualCodexEntities({ ...baseInput, entity_ids: ids, offset: 0, limit: ids.length });
          return [...res.items].sort((a, b) => (order.get(a.entity.id) ?? 999) - (order.get(b.entity.id) ?? 999));
        })
        .catch(() => []);

    void Promise.all([primaryPromise, favPromise, recentPromise])
      .then(([res, favRes, recentList]) => {
        if (seq !== seqRef.current) return;
        setOwner(res.owner);
        setTotalCount(res.total_count);
        setItems(mergeUnique([], res.items));
        setFavorites(favRes ? favRes.items : []);
        setRecentItems(recentList);
        setHasLoaded(true);
        setError(null);
      })
      .catch((err: unknown) => {
        if (seq !== seqRef.current) return;
        setItems([]);
        setFavorites([]);
        setRecentItems([]);
        setTotalCount(0);
        setHasLoaded(true);
        setError(err instanceof Error ? err.message : "Não foi possível carregar as fichas.");
      })
      .finally(() => {
        if (seq === seqRef.current) setIsLoading(false);
      });
  }, [
    scopeInput, enabled, coverageKind, coverageId, chapterId,
    trimmedQuery, normalizedType, favoritesOnly, normalizedStatus,
    hasAnyFilter, queryKey, clearAll,
  ]);

  const loadMore = useCallback(() => {
    if (!scopeInput || !enabled || isLoading || isLoadingMore || items.length >= totalCount) return;
    const seq = seqRef.current;
    const currentKey = activeKeyRef.current;
    setIsLoadingMore(true);
    setError(null);
    void listContextualCodexEntities({
      scope: scopeInput,
      coverage_kind: coverageKind,
      coverage_id: coverageId,
      chapter_id: chapterId,
      query: trimmedQuery || null,
      entity_type_id: normalizedType,
      favorites_only: favoritesOnly || null,
      status: normalizedStatus,
      offset: items.length,
      limit: CODEX_PANEL_PAGE_SIZE,
    })
      .then((res) => {
        if (seq !== seqRef.current || currentKey !== activeKeyRef.current) return;
        setOwner(res.owner);
        setTotalCount(res.total_count);
        setItems((prev) => mergeUnique(prev, res.items));
      })
      .catch((err: unknown) => {
        if (seq !== seqRef.current || currentKey !== activeKeyRef.current) return;
        setError(err instanceof Error ? err.message : "Não foi possível carregar mais fichas.");
      })
      .finally(() => {
        if (seq === seqRef.current && currentKey === activeKeyRef.current) setIsLoadingMore(false);
      });
  }, [
    scopeInput, enabled, isLoading, isLoadingMore, items.length, totalCount,
    coverageKind, coverageId, chapterId, trimmedQuery, normalizedType, favoritesOnly, normalizedStatus,
  ]);

  const hasMore = items.length < totalCount;
  return useMemo(() => ({
    items, favorites, recentItems, owner, totalCount, hasMore,
    isLoading, isLoadingMore, hasLoaded, error, loadMore, clearAll, hasAnyFilter,
  }), [items, favorites, recentItems, owner, totalCount, hasMore, isLoading, isLoadingMore, hasLoaded, error, loadMore, clearAll, hasAnyFilter]);
}
