import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCodexEntityTypes } from "@/hooks/useCodexEntityTypes";
import { useResource } from "@/hooks/useResource";
import {
  codexContextTreeResource,
  codexPanelPreferencesResource,
  contextualCodexResource,
  emptyCodexScope,
} from "@/lib/data/codexResources";
import {
  recordCodexEntityView,
  saveCodexPanelPreferences,
} from "@/lib/api/codex";
import { listBookPlotMetadata, updateChapterPlotMetadata } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import { SheetNavigationContext } from "@/lib/codex/editing";
import { matchesShortcut } from "@/utils/keyboardShortcuts";
import { codexHref, codexSheetHref, codexTimelineHref, normalizeCodexSearch } from "@/utils/codexHub";
import { projectRouteKey, projectToScopeInput, resolveActiveProject } from "@/utils/activeProject";
import type {
  CodexContextTree,
  CodexKind,
  CodexPanelPreferences,
  CodexProjectKind,
  CodexScope,
  CodexScopeInput,
  ContextualCodexResult,
} from "@/types/codex";
import type { ChapterPlotMetadata } from "@/types/worldbuilding";
import { createResource } from "@/lib/data/resource";

export type CodexPanelView = "list" | "detail" | "create";

export interface QuickCreatePrefill {
  name?: string;
  summary?: string;
  kind?: CodexKind;
}

const emptyTreeResource = createResource<CodexContextTree | null>(async () => null);
const emptyCtxQueryResource = createResource<ContextualCodexResult | null>(async () => null);
function toScopeInput(owner: CodexScope | null | undefined, fallback: CodexScopeInput | null): CodexScopeInput | null {
  if (!owner) return fallback;
  if (owner.universe_id) return { profile_id: owner.profile_id, universe_id: owner.universe_id };
  if (owner.series_id) return { profile_id: owner.profile_id, series_id: owner.series_id };
  if (owner.book_id) return { profile_id: owner.profile_id, book_id: owner.book_id };
  return fallback;
}
const emptyPrefsResource = createResource<CodexPanelPreferences | null>(async () => null);
const ORIGIN_STORAGE_KEY = "mbw_codex_origin_href";

function readStoredOrigin(): string | null {
  try { return sessionStorage.getItem(ORIGIN_STORAGE_KEY); } catch { return null; }
}
function writeStoredOrigin(href: string | null) {
  try {
    if (href) sessionStorage.setItem(ORIGIN_STORAGE_KEY, href);
    else sessionStorage.removeItem(ORIGIN_STORAGE_KEY);
  } catch { /* ignore */ }
}

export function useCodexPanelStore() {
  const { pathname, search } = useLocation();
  const [searchParams] = useSearchParams();
  const go = useNavigate();
  const sheetNavigate = useContext(SheetNavigationContext);
  const navigate = useCallback((href: string) => {
    if (sheetNavigate) sheetNavigate(href);
    else void go(href);
  }, [sheetNavigate, go]);

  const { profile } = useProfile();
  const profileId = profile?.id ?? null;
  const activeProject = useMemo(() => resolveActiveProject(pathname, searchParams), [pathname, searchParams]);
  const isEditorRoute = pathname === "/books/editor";
  const isExpandedRoute = Boolean(activeProject?.isExpandedRoute || pathname.startsWith("/codex"));
  const projectKey = activeProject ? projectRouteKey(activeProject) : null;
  const scopeInput = useMemo(
    () => (profileId && activeProject ? projectToScopeInput(profileId, activeProject) : null),
    [profileId, activeProject],
  );

  const [isOpen, setIsOpen] = useState(false);
  const [panelView, setPanelView] = useState<CodexPanelView>("list");
  const [query, setQuery] = useState("");
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [quickCreatePrefill, setQuickCreatePrefill] = useState<QuickCreatePrefill | null>(null);
  const [manualCoverageByProject, setManualCoverageByProject] = useState<Record<string, { kind: CodexProjectKind; id: string }>>({});
  const [panelWidth, setPanelWidth] = useState(340);
  const [shortcut, setShortcut] = useState("Mod+Shift+K");
  const [announcement, setAnnouncement] = useState("");
  const [disabledHintOpen, setDisabledHintOpen] = useState(false);
  const [originHref, setOriginHref] = useState<string | null>(() => readStoredOrigin());
  const [plotMetadata, setPlotMetadata] = useState<ChapterPlotMetadata | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const triggerRef = useRef<HTMLElement | null>(null);
  const beforeCloseRef = useRef<(() => void) | null>(null);
  const onOpenPanelRef = useRef<(() => void) | null>(null);
  const lastProfileRef = useRef<string | null>(profileId);
  const lastProjectRef = useRef<string | null>(projectKey);
  const lastEditorBookRef = useRef<string | null>(null);

  const prefsRes = useResource(profileId ? codexPanelPreferencesResource(profileId) : emptyPrefsResource);
  useEffect(() => {
    if (!prefsRes.data) return;
    setPanelWidth(Math.min(384, Math.max(320, prefsRes.data.panel_width || 340)));
    setShortcut(prefsRes.data.shortcut || "Mod+Shift+K");
  }, [prefsRes.data]);

  // Reset state cleanly on profile switch or leaving a project
  useEffect(() => {
    if (lastProfileRef.current !== profileId) {
      lastProfileRef.current = profileId;
      setIsOpen(false);
      setPanelView("list");
      setQuery("");
      setSelectedEntityId(null);
      setManualCoverageByProject({});
      setOriginHref(null);
      writeStoredOrigin(null);
    }
  }, [profileId]);

  useEffect(() => {
    if (!activeProject) {
      setIsOpen(false);
      setDisabledHintOpen(false);
    } else if (!isExpandedRoute) {
      // keep origin fresh only when navigating inside non-codex project pages
      lastEditorBookRef.current = activeProject.kind === "book" ? activeProject.id : null;
    }
    if (lastProjectRef.current !== projectKey) {
      lastProjectRef.current = projectKey;
      setSelectedEntityId(null);
      setPanelView("list");
      setQuery("");
      setEntityTypeFilter("all");
      setFavoritesOnly(false);
      setStatusFilter("");
      setQuickCreatePrefill(null);
    }
  }, [activeProject, projectKey, isExpandedRoute]);

  const shouldLoadTree = Boolean(scopeInput && !isExpandedRoute);
  const treeRes = useResource(
    shouldLoadTree ? codexContextTreeResource(scopeInput!, activeProject?.chapterId ?? null) : emptyTreeResource,
  );
  const tree = treeRes.data;
  const manualCoverage = projectKey ? manualCoverageByProject[projectKey] ?? null : null;
  const effectiveCoverage = manualCoverage ?? (tree?.default_coverage
    ? { kind: (tree.default_coverage.kind === "chapter" ? "book" : tree.default_coverage.kind) as CodexProjectKind, id: tree.default_coverage.id }
    : null);

  const shouldLoadList = Boolean(scopeInput && isOpen && !isExpandedRoute);
  const queryInput = useMemo(() => {
    if (!scopeInput || !shouldLoadList) return null;
    return {
      scope: scopeInput,
      coverage_kind: effectiveCoverage?.kind ?? null,
      coverage_id: effectiveCoverage?.id ?? null,
      chapter_id: activeProject?.chapterId ?? null,
      limit: 500,
    };
  }, [scopeInput, shouldLoadList, effectiveCoverage?.kind, effectiveCoverage?.id, activeProject?.chapterId]);

  const entitiesRes = useResource(queryInput ? contextualCodexResource(queryInput) : emptyCtxQueryResource);
  const typesState = useCodexEntityTypes(profileId ?? undefined);
  const items = useMemo(() => entitiesRes.data?.items ?? [], [entitiesRes.data]);
  const ownerScope = useMemo(
    () => toScopeInput(tree?.owner ?? entitiesRes.data?.owner, scopeInput),
    [tree?.owner, entitiesRes.data?.owner, scopeInput],
  );

  // Plot metadata for active chapter in editor
  useEffect(() => {
    const bookId = activeProject?.kind === "book" ? activeProject.id : null;
    const chapterId = activeProject?.chapterId ?? null;
    if (!bookId || !chapterId || !isOpen) {
      setPlotMetadata(null);
      return;
    }
    let active = true;
    void listBookPlotMetadata(bookId)
      .then((rows) => {
        if (active) setPlotMetadata(rows.find((r) => r.chapter_id === chapterId) ?? null);
      })
      .catch(() => { if (active) setPlotMetadata(null); });
    return () => { active = false; };
  }, [activeProject?.kind, activeProject?.id, activeProject?.chapterId, isOpen, version]);

  useEffect(() => subscribeDataChanges((change) => {
    if (change === "codex" || change === "books" || change === "series" || change === "universes" || change === "restore") {
      setVersion((v) => v + 1);
    }
  }), []);

  const refresh = useCallback(() => {
    void treeRes.refresh();
    void entitiesRes.refresh();
    void typesState.refresh();
    setVersion((v) => v + 1);
  }, [treeRes, entitiesRes, typesState]);

  const setCoverage = useCallback((kind: CodexProjectKind, id: string) => {
    if (!projectKey) return;
    setManualCoverageByProject((prev) => ({ ...prev, [projectKey]: { kind, id } }));
  }, [projectKey]);

  const resetCoverage = useCallback(() => {
    if (!projectKey) return;
    setManualCoverageByProject((prev) => {
      const next = { ...prev };
      delete next[projectKey];
      return next;
    });
  }, [projectKey]);

  const saveWidth = useCallback((nextWidth: number) => {
    const clamped = Math.min(384, Math.max(320, Math.round(nextWidth)));
    setPanelWidth(clamped);
    if (profileId) {
      void saveCodexPanelPreferences({ profile_id: profileId, panel_width: clamped }).catch(() => { /* preserve local */ });
    }
  }, [profileId]);

  const openPanel = useCallback((trigger?: HTMLElement | null) => {
    if (!activeProject) {
      setDisabledHintOpen(true);
      setAnnouncement("Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.");
      return;
    }
    if (trigger) triggerRef.current = trigger;
    onOpenPanelRef.current?.();
    setIsOpen(true);
  }, [activeProject]);

  const closePanel = useCallback(() => {
    setIsOpen(false);
    const restoreEditor = beforeCloseRef.current;
    if (restoreEditor) {
      restoreEditor();
      return;
    }
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const toggleFromSidebar = useCallback((trigger?: HTMLElement | null, closeMobileNav?: () => void) => {
    if (!activeProject) {
      setDisabledHintOpen((v) => !v);
      setAnnouncement("Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.");
      return;
    }
    if (isExpandedRoute) {
      closeMobileNav?.();
      const fallback = activeProject.kind === "book"
        ? `/books/view?bookId=${encodeURIComponent(activeProject.id)}`
        : `/library?${activeProject.kind}Id=${encodeURIComponent(activeProject.id)}`;
      navigate(originHref && !originHref.startsWith("/codex") ? originHref : fallback);
      return;
    }
    closeMobileNav?.();
    if (isOpen) closePanel();
    else openPanel(trigger);
  }, [activeProject, isExpandedRoute, originHref, navigate, isOpen, closePanel, openPanel]);

  const openEntityDetail = useCallback((entityId: string) => {
    setSelectedEntityId(entityId);
    setPanelView("detail");
    setLinkError(null);
    if (scopeInput) {
      void recordCodexEntityView(scopeInput, entityId).catch(() => { /* non-blocking */ });
    }
  }, [scopeInput]);

  const openLookupFromSelection = useCallback((text: string) => {
    const clean = text.trim();
    if (!activeProject || !clean) return;
    onOpenPanelRef.current?.();
    setIsOpen(true);
    setSelectedEntityId(null);
    setPanelView("list");
    setQuery(clean);
    const norm = normalizeCodexSearch(clean);
    const exact = items.find((i) => normalizeCodexSearch(i.entity.name) === norm);
    if (exact) openEntityDetail(exact.entity.id);
  }, [activeProject, items, openEntityDetail]);

  const openQuickCreate = useCallback((prefill?: QuickCreatePrefill | null) => {
    if (!activeProject) return;
    onOpenPanelRef.current?.();
    setIsOpen(true);
    setQuickCreatePrefill(prefill ?? null);
    setPanelView("create");
  }, [activeProject]);

  const expandToFullCodex = useCallback((eventId?: string) => {
    if (!activeProject || !scopeInput) return;
    if (!isExpandedRoute) {
      const currentHref = `${pathname}${search}`;
      setOriginHref(currentHref);
      writeStoredOrigin(currentHref);
    }
    setIsOpen(false);
    if (eventId) {
      navigate(codexTimelineHref(scopeInput));
      return;
    }
    if (panelView === "detail" && selectedEntityId) {
      navigate(codexSheetHref(scopeInput, selectedEntityId));
      return;
    }
    const targetProject = { id: activeProject.id, kind: activeProject.kind };
    const prefKey = `${profileId}:${activeProject.kind}:${activeProject.id}`;
    if (query.trim()) {
      try {
        sessionStorage.setItem(`mbw-codex-pref:${prefKey}`, JSON.stringify({
          search: query.trim(), favoritesOnly, statusFilter, view: "grid",
        }));
      } catch { /* ignore */ }
      navigate(codexHref(targetProject, entityTypeFilter || "all", "entries"));
      return;
    }
    navigate(codexHref(targetProject, "all", "overview"));
  }, [activeProject, scopeInput, isExpandedRoute, pathname, search, navigate, panelView, selectedEntityId, query, profileId, favoritesOnly, statusFilter, entityTypeFilter]);

  const toggleLinkToActiveChapter = useCallback(async (entityId: string) => {
    const bookId = activeProject?.kind === "book" ? activeProject.id : null;
    const chapterId = activeProject?.chapterId ?? null;
    if (!bookId || !chapterId || linkBusy) return;
    setLinkBusy(true);
    setLinkError(null);
    try {
      const latest = await listBookPlotMetadata(bookId);
      const metadata = latest.find((row) => row.chapter_id === chapterId);
      const current = metadata?.linked_entity_ids ?? [];
      const next = current.includes(entityId) ? current.filter((id) => id !== entityId) : [...current, entityId];
      const updated = await updateChapterPlotMetadata(chapterId, {
        plot_status: metadata?.plot_status ?? "draft",
        plot_act: metadata?.plot_act ?? "Ato 1",
        synopsis: metadata?.synopsis ?? "",
        pov_entity_id: metadata?.pov_entity_id ?? null,
        location_entity_id: metadata?.location_entity_id ?? null,
        linked_entity_ids: next,
      });
      setPlotMetadata(updated);
      refresh();
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : "Não foi possível atualizar o vínculo.");
    } finally {
      setLinkBusy(false);
    }
  }, [activeProject, linkBusy, refresh]);

  // Global configurable shortcut (default Mod+Shift+K)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!matchesShortcut(event, shortcut)) return;
      if (!activeProject || isExpandedRoute) return;
      event.preventDefault();
      if (isOpen) closePanel();
      else openPanel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut, activeProject, isExpandedRoute, isOpen, closePanel, openPanel]);

  const isLinkedToActiveChapter = useCallback(
    (entityId: string) => Boolean(plotMetadata?.linked_entity_ids.includes(entityId) || plotMetadata?.pov_entity_id === entityId || plotMetadata?.location_entity_id === entityId),
    [plotMetadata],
  );

  const projectName = tree?.opened_project.name ?? null;
  const ownerLabel = tree?.owner_label ?? null;
  const isArchived = Boolean(tree?.owner.is_archived || tree?.opened_project.is_archived);
  const resolvedEmpty = Boolean(!scopeInput && emptyCodexScope);

  return {
    profileId, activeProject, projectName, ownerLabel, isArchived, scopeInput, ownerScope,
    isEditorRoute, isExpandedRoute, originHref, resolvedEmpty,
    isOpen, openPanel, closePanel, toggleFromSidebar,
    panelView, setPanelView, query, setQuery,
    selectedEntityId, setSelectedEntityId, openEntityDetail,
    entityTypeFilter, setEntityTypeFilter, favoritesOnly, setFavoritesOnly,
    statusFilter, setStatusFilter,
    quickCreatePrefill, setQuickCreatePrefill, openQuickCreate, openLookupFromSelection,
    tree, items, types: typesState.types,
    isLoading: treeRes.isLoading || entitiesRes.isLoading,
    error: treeRes.error || entitiesRes.error,
    effectiveCoverage, isManualCoverage: Boolean(manualCoverage),
    setCoverage, resetCoverage,
    panelWidth, saveWidth, shortcut,
    announcement, disabledHintOpen, setDisabledHintOpen,
    expandToFullCodex, refresh,
    isLinkedToActiveChapter, toggleLinkToActiveChapter, linkBusy, linkError,
    registerEditorCallbacks: (onOpen: (() => void) | null, onClose: (() => void) | null) => {
      onOpenPanelRef.current = onOpen;
      beforeCloseRef.current = onClose;
    },
  };
}

export type CodexPanelStore = ReturnType<typeof useCodexPanelStore>;
