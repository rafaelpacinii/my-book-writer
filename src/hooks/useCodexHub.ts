import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { SheetNavigationContext } from "@/lib/codex/editing";
import { useProfile } from "@/hooks/useProfile";
import { useCodex, useCodexContexts } from "@/hooks/useCodex";
import { useCodexEntityTypes } from "@/hooks/useCodexEntityTypes";
import { useResource } from "@/hooks/useResource";
import { codexScopeResource, emptyCodexScope } from "@/lib/data/codexResources";
import { toggleCodexEntityFavorite } from "@/lib/api/codex";
import {
  codexHref, codexNewSheetHref, codexSheetHref, codexTimelineHref, contextKey, contextScope, filterCodex, resolveCodexRouteSection,
} from "@/utils/codexHub";
import { consumeCodexExpandHandoff } from "@/lib/codex/handoff";
import type { CodexEntity, CodexFilterKind, CodexScopeInput, CodexViewSection } from "@/types/codex";

function readPref(key: string): { view?: "grid" | "list"; favoritesOnly?: boolean; statusFilter?: string; tag?: string; search?: string } {
  try {
    const raw = sessionStorage.getItem(`mbw-codex-pref:${key}`);
    return raw ? (JSON.parse(raw) as { view?: "grid" | "list"; favoritesOnly?: boolean; statusFilter?: string; tag?: string; search?: string }) : {};
  } catch { return {}; }
}

export function useCodexHub() {
  const go = useNavigate();
  const sheetNavigate = useContext(SheetNavigationContext);
  const navigate = (href: string) => { if (sheetNavigate) sheetNavigate(href); else void go(href); };
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const selectedId = pathname === "/codex/sheet" ? params.get("entityId") : null;
  const profile = useProfile();
  const contexts = useCodexContexts(profile.profile?.id);
  const typesState = useCodexEntityTypes(profile.profile?.id);
  const bookId = params.get("bookId");
  const universeId = params.get("universeId");
  const seriesId = params.get("seriesId");
  const hasExplicitScope = [bookId, seriesId, universeId].some(id => id !== null);
  const hasExplicitView = Boolean(params.get("view"));
  const isDirectory = pathname === "/codex" && !hasExplicitScope && !hasExplicitView;
  const openDirectory = () => navigate("/library");
  const invalidScope = [bookId, seriesId, universeId].filter(id => id !== null).length > 1;
  const requested: CodexScopeInput | null = !profile.profile || invalidScope ? null
    : seriesId !== null ? { profile_id: profile.profile.id, series_id: seriesId }
    : bookId !== null ? { profile_id: profile.profile.id, book_id: bookId }
      : universeId !== null ? { profile_id: profile.profile.id, universe_id: universeId } : null;
  const resolved = useResource(requested ? codexScopeResource(requested) : emptyCodexScope);
  const target = (requested ? resolved.data : null) ?? requested;
  const context = requested
    ? contexts.contexts.find((item) => item.kind === (target?.universe_id ? "universe" : target?.series_id ? "series" : "book")
      && item.id === (target?.universe_id ?? target?.series_id ?? target?.book_id))
    : !hasExplicitScope ? contexts.contexts.find(item => !item.is_archived) : undefined;
  const scope = context && profile.profile ? requested ?? contextScope(profile.profile.id, context) : null;
  const project = scope?.book_id ? { id: scope.book_id, kind: "book" as const }
    : scope?.series_id ? { id: scope.series_id, kind: "series" as const } : context;
  const data = useCodex(scope);
  const section: CodexViewSection = resolveCodexRouteSection(pathname, params);
  const paramKind = params.get("kind");
  const selectedEntity = data.entities.find((item) => item.id === selectedId);
  const kind: CodexFilterKind = selectedEntity
    ? (paramKind && paramKind !== "all" ? paramKind : selectedEntity.kind)
    : paramKind || "all";
  const lastCatalogKindRef = useRef<CodexFilterKind>("all");
  useEffect(() => {
    if (!selectedId && pathname === "/codex") lastCatalogKindRef.current = kind;
  }, [selectedId, pathname, kind]);
  const backKind: CodexFilterKind = selectedId ? lastCatalogKindRef.current : kind;

  const ctxKey = context ? `${profile.profile?.id}:${contextKey(context)}` : "none";
  const projKey = project ? contextKey(project) : "none";
  const ownerKey = context ? contextKey(context) : null;
  const [prefKey, setPrefKey] = useState(ctxKey);
  const [tag, setTag] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">(() => readPref(ctxKey).view ?? "grid");
  const [favoritesOnly, setFavoritesOnly] = useState(() => Boolean(readPref(ctxKey).favoritesOnly));
  const [statusFilter, setStatusFilter] = useState(() => readPref(ctxKey).statusFilter ?? "");
  const [creationKey, setCreationKey] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const handoff = profile.profile?.id && context
      ? consumeCodexExpandHandoff(profile.profile.id, projKey, ownerKey)
      : null;
    const saved = readPref(ctxKey);
    setPrefKey(ctxKey);
    if (handoff) {
      setSearch(handoff.query);
      setTag("");
      setView(saved.view ?? "grid");
      setFavoritesOnly(handoff.favoritesOnly);
      setStatusFilter(handoff.statusFilter);
    } else {
      setSearch(saved.search ?? "");
      setTag(saved.tag ?? "");
      setView(saved.view ?? "grid");
      setFavoritesOnly(Boolean(saved.favoritesOnly));
      setStatusFilter(saved.statusFilter ?? "");
    }
  }, [ctxKey, projKey, ownerKey, profile.profile?.id, context]);

  useEffect(() => {
    if (!context || prefKey !== ctxKey) return;
    try {
      sessionStorage.setItem(`mbw-codex-pref:${ctxKey}`, JSON.stringify({ view, favoritesOnly, statusFilter, search, tag }));
    } catch { /* ignore storage quota in preview */ }
  }, [context, ctxKey, prefKey, view, favoritesOnly, statusFilter, search, tag]);

  const dialogKey = `${profile.profile?.id}:${ctxKey}:${kind}`;
  const setCreating = (open: boolean) => {
    if (open && scope && !context?.is_archived) {
      navigate(codexNewSheetHref(scope, { kind }));
      return;
    }
    setCreationKey(open ? dialogKey : null);
  };
  const chooseContext = (value: string) => {
    const next = contexts.contexts.find((item) => contextKey(item) === value);
    if (!next) return;
    if (section === "timeline" && profile.profile) navigate(codexTimelineHref(contextScope(profile.profile.id, next)));
    else navigate(codexHref(next, kind, section));
  };
  const chooseKind = (next: CodexFilterKind) => {
    if (project && (next !== kind || section !== "entries")) navigate(codexHref(project, next, "entries"));
  };
  const chooseSection = (next: CodexViewSection) => {
    if (!project || !scope) return;
    if (next === "timeline") navigate(codexTimelineHref(scope));
    else navigate(codexHref(project, kind, next));
  };
  const toggleFavorite = async (entity: CodexEntity) => {
    if (!scope || context?.is_archived) return;
    const next = !entity.is_favorite;
    try {
      await toggleCodexEntityFavorite(scope, entity.id, next);
      setAnnouncement(next ? `${entity.name} adicionada aos favoritos.` : `${entity.name} removida dos favoritos.`);
    } catch (failure) {
      setAnnouncement(failure instanceof Error ? failure.message : "Não foi possível atualizar os favoritos.");
    }
  };
  const availableStatuses = useMemo(
    () => [...new Set(data.entities.map((item) => (item.status ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [data.entities],
  );
  const visible = useMemo(
    () => filterCodex(data.entities, kind, search, { favoritesOnly, statusFilter, tag, types: typesState.types }),
    [data.entities, kind, search, favoritesOnly, statusFilter, tag, typesState.types],
  );
  const clearFilters = () => { setSearch(""); setFavoritesOnly(false); setStatusFilter(""); setTag(""); chooseKind("all"); };
  const error = profile.error ?? contexts.error
    ?? (invalidScope ? "Escolha apenas um livro, série ou universo para o Códice." : null)
    ?? (requested ? resolved.error : null) ?? data.error ?? typesState.error;

  return {
    ...data, profileId: profile.profile?.id, contexts: contexts.contexts, context, scope, project,
    hasExplicitScope, isDirectory, openDirectory,
    types: typesState.types, typesRefresh: typesState.refresh,
    section, chooseSection, kind, backKind, chooseKind, search, setSearch,
    view, setView, tag, setTag, favoritesOnly, setFavoritesOnly, statusFilter, setStatusFilter, availableStatuses,
    clearFilters, chooseContext, toggleFavorite,
    creating: creationKey === dialogKey, setCreating,
    announcement, selectedId, visible, error,
    isLoading: profile.isLoading || contexts.isLoading || typesState.isLoading || Boolean(requested && resolved.isLoading) || data.isLoading,
    canCreate: Boolean(scope && !context?.is_archived && !error),
    retry: () => { void profile.refreshProfile(); void contexts.refresh(); void typesState.refresh(); void resolved.refresh(); void data.refresh(); },
    created: (id: string, name: string) => {
      setCreating(false);
      setAnnouncement(`Ficha ${name} criada.`);
      if (scope) navigate(codexSheetHref(scope, id));
    },
  };
}
export type CodexHub = ReturnType<typeof useCodexHub>;
