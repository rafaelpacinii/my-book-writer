import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCodexEntityTypes } from "@/hooks/useCodexEntityTypes";
import { useCodexPanelSearch } from "@/hooks/useCodexPanelSearch";
import { useInternalLinkNavigation } from "@/hooks/useInternalLinkNavigation";
import { useResource } from "@/hooks/useResource";
import {
  codexContextTreeResource,
  codexPanelPreferencesResource,
  emptyCodexScope,
} from "@/lib/data/codexResources";
import {
  listContextualCodexEntities,
  recordCodexEntityView,
  saveCodexPanelPreferences,
} from "@/lib/api/codex";
import {
  clearCodexHandoffs,
  clearCodexOrigin,
  clearCodexPanelReturn,
  peekCodexPanelReturn,
  readCodexOrigin,
  saveCodexExpandHandoff,
  saveCodexOrigin,
  saveCodexPanelReturn,
  saveEditorReturnAnchor,
  type EditorReturnAnchor,
} from "@/lib/codex/handoff";
import { listBookPlotMetadata, updateChapterPlotMetadata } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import { SheetNavigationContext } from "@/lib/codex/editing";
import { matchesShortcut } from "@/utils/keyboardShortcuts";
import { codexHref, codexSheetHref, codexTimelineHref, normalizeCodexSearch } from "@/utils/codexHub";
import { projectRouteKey, projectToScopeInput, resolveActiveProject, isCodexProjectPickerRoute, type ActiveProjectRef } from "@/utils/activeProject";
import type {
  CodexContextTree,
  CodexKind,
  CodexPanelPreferences,
  CodexProjectKind,
  CodexScope,
  CodexScopeInput,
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
const emptyPrefsResource = createResource<CodexPanelPreferences | null>(async () => null);

function toScopeInput(owner: CodexScope | null | undefined, fallback: CodexScopeInput | null): CodexScopeInput | null {
  if (!owner) return fallback;
  if (owner.universe_id) return { profile_id: owner.profile_id, universe_id: owner.universe_id };
  if (owner.series_id) return { profile_id: owner.profile_id, series_id: owner.series_id };
  if (owner.book_id) return { profile_id: owner.profile_id, book_id: owner.book_id };
  return fallback;
}

function toOwnerKey(owner: CodexScope | null | undefined): string | null {
  if (!owner) return null;
  if (owner.universe_id) return `universe:${owner.universe_id}`;
  if (owner.series_id) return `series:${owner.series_id}`;
  if (owner.book_id) return `book:${owner.book_id}`;
  return null;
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
  const routeProject = useMemo(() => resolveActiveProject(pathname, searchParams), [pathname, searchParams]);
  const [transientProject, setTransientProject] = useState<ActiveProjectRef | null>(null);
  const isPickerRoute = isCodexProjectPickerRoute(pathname, routeProject);
  const activeProject = routeProject ?? (isPickerRoute ? transientProject : null);
  const canOpenCodex = Boolean(activeProject || isPickerRoute);
  const needsProjectChoice = isPickerRoute && !activeProject;
  const isTransientProject = Boolean(!routeProject && isPickerRoute && transientProject);
  const isEditorRoute = pathname === "/books/editor";
  const isExpandedRoute = Boolean(routeProject?.isExpandedRoute || pathname.startsWith("/codex"));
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
  const [quickCreateDirty, setQuickCreateDirty] = useState(false);
  const [quickCreateBusy, setQuickCreateBusy] = useState(false);
  const [discardPromptOpen, setDiscardPromptOpen] = useState(false);
  const [manualCoverageByProject, setManualCoverageByProject] = useState<Record<string, { kind: CodexProjectKind; id: string }>>({});
  const [panelWidth, setPanelWidth] = useState(340);
  const [shortcut, setShortcut] = useState("Mod+Shift+K");
  const [announcement, setAnnouncement] = useState("");
  const [disabledHintOpen, setDisabledHintOpen] = useState(false);
  const [originHref, setOriginHref] = useState<string | null>(() => readCodexOrigin(profileId));
  const [plotMetadata, setPlotMetadata] = useState<ChapterPlotMetadata | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [pendingScrollTop, setPendingScrollTop] = useState<number | null>(null);

  const triggerRef = useRef<HTMLElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const beforeCloseRef = useRef<(() => void) | null>(null);
  const onOpenPanelRef = useRef<(() => void) | null>(null);
  const captureEditorAnchorRef = useRef<(() => EditorReturnAnchor | null) | null>(null);
  const saveEditorRef = useRef<(() => Promise<boolean>) | null>(null);
  const lastProfileRef = useRef<string | null>(profileId);
  const lastProjectRef = useRef<string | null>(projectKey);
  const lastExpandedRef = useRef<boolean>(isExpandedRoute);
  const pendingDiscardActionRef = useRef<(() => void) | null>(null);
  const discardReturnFocusRef = useRef<HTMLElement | null>(null);
  const discardResetRef = useRef<(() => void) | null>(null);
  const lookupSeqRef = useRef(0);

  const prefsRes = useResource(profileId ? codexPanelPreferencesResource(profileId) : emptyPrefsResource);
  useEffect(() => {
    if (!prefsRes.data) return;
    setPanelWidth(Math.min(384, Math.max(320, prefsRes.data.panel_width || 340)));
    setShortcut(prefsRes.data.shortcut || "Mod+Shift+K");
  }, [prefsRes.data]);

  // Reset state and transient handoffs cleanly on real profile switch (not initial null -> profile load)
  useEffect(() => {
    if (lastProfileRef.current === profileId) return;
    const switchedProfile = lastProfileRef.current !== null;
    lastProfileRef.current = profileId;
    if (!switchedProfile) return;
    lookupSeqRef.current += 1;
    clearCodexHandoffs();
    setIsOpen(false);
    setPanelView("list");
    setQuery("");
    setEntityTypeFilter("all");
    setFavoritesOnly(false);
    setStatusFilter("");
    setSelectedEntityId(null);
    setQuickCreatePrefill(null);
    setQuickCreateDirty(false);
    setQuickCreateBusy(false);
    setDiscardPromptOpen(false);
    pendingDiscardActionRef.current = null;
    setManualCoverageByProject({});
    setTransientProject(null);
    setOriginHref(null);
    setPendingScrollTop(null);
  }, [profileId]);

  useEffect(() => {
    setOriginHref(readCodexOrigin(profileId));
  }, [profileId]);

  // Clear transient selection when entering any real project route or leaving picker routes
  useEffect(() => {
    if (routeProject || (!isPickerRoute && !isExpandedRoute)) {
      setTransientProject(null);
    }
  }, [routeProject, isPickerRoute, isExpandedRoute]);

  // Restore panel return state when coming back from expanded Codex, or reset on project change
  useEffect(() => {
    if (!canOpenCodex) {
      setIsOpen(false);
      setDisabledHintOpen(false);
      setQuickCreateDirty(false);
      setQuickCreateBusy(false);
      setDiscardPromptOpen(false);
    }
    const projectChanged = lastProjectRef.current !== projectKey;
    const returnedFromExpanded = lastExpandedRef.current && !isExpandedRoute;
    lastExpandedRef.current = isExpandedRoute;
    if (projectChanged || returnedFromExpanded) {
      lastProjectRef.current = projectKey;
      lookupSeqRef.current += 1;
      setQuickCreatePrefill(null);
      setQuickCreateDirty(false);
      setQuickCreateBusy(false);
      setDiscardPromptOpen(false);
      pendingDiscardActionRef.current = null;
      const ret = profileId && projectKey && !isExpandedRoute
        ? peekCodexPanelReturn(profileId, projectKey)
        : null;
      if (ret) {
        clearCodexPanelReturn();
        setQuery(ret.query);
        setEntityTypeFilter(ret.entityTypeFilter);
        setFavoritesOnly(ret.favoritesOnly);
        setStatusFilter(ret.statusFilter);
        if (ret.coverageKind && ret.coverageId) {
          setManualCoverageByProject((prev) => ({
            ...prev,
            [projectKey!]: { kind: ret.coverageKind!, id: ret.coverageId! },
          }));
        }
        setSelectedEntityId(ret.selectedEntityId);
        setPanelView(ret.panelView === "create" ? "list" : ret.panelView);
        setPendingScrollTop(ret.listScrollTop);
        if (ret.wasOpen) setIsOpen(true);
      } else if (projectChanged) {
        setSelectedEntityId(null);
        setPanelView("list");
        setQuery("");
        setEntityTypeFilter("all");
        setFavoritesOnly(false);
        setStatusFilter("");
        setPendingScrollTop(null);
      }
    }
  }, [activeProject, canOpenCodex, projectKey, isExpandedRoute, profileId]);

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
  const searchState = useCodexPanelSearch({
    scopeInput,
    profileId,
    enabled: shouldLoadList,
    coverageKind: effectiveCoverage?.kind ?? null,
    coverageId: effectiveCoverage?.id ?? null,
    chapterId: activeProject?.chapterId ?? null,
    query,
    entityTypeFilter,
    favoritesOnly,
    statusFilter,
    version,
  });

  // Apply deferred list scrollTop after data loads on return from expanded Codex
  useEffect(() => {
    if (pendingScrollTop === null || !isOpen || panelView !== "list" || !searchState.hasLoaded || searchState.isLoading) return;
    const target = listScrollRef.current;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      target.scrollTop = pendingScrollTop;
      setPendingScrollTop(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingScrollTop, isOpen, panelView, searchState.hasLoaded, searchState.isLoading]);

  const typesState = useCodexEntityTypes(profileId ?? undefined);
  const ownerScope = useMemo(
    () => toScopeInput(tree?.owner ?? searchState.owner, scopeInput),
    [tree?.owner, searchState.owner, scopeInput],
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
    void typesState.refresh();
    setVersion((v) => v + 1);
  }, [treeRes, typesState]);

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

  const clearFilters = useCallback(() => {
    setQuery("");
    setEntityTypeFilter("all");
    setFavoritesOnly(false);
    setStatusFilter("");
  }, []);

  const setPanelWidthLocal = useCallback((nextWidth: number) => {
    setPanelWidth(Math.min(384, Math.max(320, Math.round(nextWidth))));
  }, []);

  const saveWidth = useCallback((nextWidth: number) => {
    const clamped = Math.min(384, Math.max(320, Math.round(nextWidth)));
    setPanelWidth(clamped);
    if (profileId) {
      void saveCodexPanelPreferences({ profile_id: profileId, panel_width: clamped }).catch(() => { /* preserve local */ });
    }
  }, [profileId]);

  const requestLeaveQuickCreate = useCallback((proceed: () => void) => {
    if (quickCreateBusy) return;
    if (isOpen && panelView === "create" && quickCreateDirty) {
      discardReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      pendingDiscardActionRef.current = proceed;
      setDiscardPromptOpen(true);
      return;
    }
    proceed();
  }, [isOpen, panelView, quickCreateDirty, quickCreateBusy]);

  const cancelDiscardQuickCreate = useCallback(() => {
    setDiscardPromptOpen(false);
    pendingDiscardActionRef.current = null;
    const focusEl = discardReturnFocusRef.current;
    discardReturnFocusRef.current = null;
    requestAnimationFrame(() => focusEl?.focus());
  }, []);

  const confirmDiscardQuickCreate = useCallback(() => {
    const action = pendingDiscardActionRef.current;
    pendingDiscardActionRef.current = null;
    discardReturnFocusRef.current = null;
    setDiscardPromptOpen(false);
    setQuickCreateDirty(false);
    setQuickCreatePrefill(null);
    setPanelView("list");
    discardResetRef.current?.();
    action?.();
  }, []);

  // Guard internal links, history traversal and browser unload when quick-create has unsaved input
  const quickCreateGuarded = Boolean(isOpen && panelView === "create" && (quickCreateDirty || quickCreateBusy) && !isExpandedRoute);
  const handleGuardedNavigation = useCallback((href: string, proceed = () => { void go(href); }) => {
    requestLeaveQuickCreate(proceed);
  }, [go, requestLeaveQuickCreate]);
  useInternalLinkNavigation(quickCreateGuarded, handleGuardedNavigation);

  useEffect(() => {
    if (!quickCreateGuarded) return;
    const onUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [quickCreateGuarded]);

  const openPanel = useCallback((trigger?: HTMLElement | null) => {
    if (!canOpenCodex) {
      setDisabledHintOpen(true);
      setAnnouncement("Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.");
      return;
    }
    if (trigger) triggerRef.current = trigger;
    onOpenPanelRef.current?.();
    setIsOpen(true);
  }, [canOpenCodex]);

  const selectTransientProject = useCallback((project: { kind: CodexProjectKind; id: string }) => {
    if (!isPickerRoute) return;
    requestLeaveQuickCreate(() => {
      setTransientProject({ kind: project.kind, id: project.id, chapterId: null, isExpandedRoute: false });
      setSelectedEntityId(null);
      setPanelView("list");
      setQuery("");
      setEntityTypeFilter("all");
      setFavoritesOnly(false);
      setStatusFilter("");
      setIsOpen(true);
    });
  }, [isPickerRoute, requestLeaveQuickCreate]);

  const clearTransientProject = useCallback(() => {
    requestLeaveQuickCreate(() => {
      setTransientProject(null);
      setSelectedEntityId(null);
      setPanelView("list");
      setQuery("");
      setEntityTypeFilter("all");
      setFavoritesOnly(false);
      setStatusFilter("");
    });
  }, [requestLeaveQuickCreate]);

  const closePanelImmediate = useCallback(() => {
    setIsOpen(false);
    const restoreEditor = beforeCloseRef.current;
    if (restoreEditor) {
      restoreEditor();
      return;
    }
    requestAnimationFrame(() => {
      const target = triggerRef.current;
      if (target && target.isConnected && !target.closest("[inert]")) {
        target.focus();
        return;
      }
      const fallbackTrigger = Array.from(document.querySelectorAll<HTMLElement>("[data-codex-trigger]"))
        .find((el) => el.getClientRects().length > 0 && !el.closest("[inert]"));
      (fallbackTrigger ?? document.getElementById("main-content"))?.focus();
    });
  }, []);

  const closePanel = useCallback(() => {
    requestLeaveQuickCreate(closePanelImmediate);
  }, [requestLeaveQuickCreate, closePanelImmediate]);

  const toggleFromSidebar = useCallback((trigger?: HTMLElement | null, closeMobileNav?: () => void) => {
    if (!canOpenCodex && !isExpandedRoute) {
      setDisabledHintOpen((v) => !v);
      setAnnouncement("Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.");
      return;
    }
    if (isExpandedRoute) {
      closeMobileNav?.();
      const fallback = routeProject?.kind === "book"
        ? `/books/view?bookId=${encodeURIComponent(routeProject.id)}`
        : routeProject
          ? `/library?${routeProject.kind}Id=${encodeURIComponent(routeProject.id)}`
          : "/library";
      navigate(originHref && !originHref.startsWith("/codex") ? originHref : fallback);
      return;
    }
    closeMobileNav?.();
    if (isOpen) closePanel();
    else openPanel(trigger);
  }, [canOpenCodex, routeProject, isExpandedRoute, originHref, navigate, isOpen, closePanel, openPanel]);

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
    if (!activeProject || !clean || !scopeInput) return;
    requestLeaveQuickCreate(() => {
      onOpenPanelRef.current?.();
      setIsOpen(true);
      setSelectedEntityId(null);
      setPanelView("list");
      setQuery(clean);
      const seq = ++lookupSeqRef.current;
      const norm = normalizeCodexSearch(clean);
      void listContextualCodexEntities({
        scope: scopeInput,
        coverage_kind: effectiveCoverage?.kind ?? null,
        coverage_id: effectiveCoverage?.id ?? null,
        chapter_id: activeProject.chapterId ?? null,
        query: clean,
        limit: 20,
        offset: 0,
      }).then((res) => {
        if (seq !== lookupSeqRef.current) return;
        const exact = res.items.filter((i) => normalizeCodexSearch(i.entity.name) === norm);
        if (exact.length === 1) openEntityDetail(exact[0].entity.id);
      }).catch(() => { /* keep search list visible */ });
    });
  }, [activeProject, scopeInput, requestLeaveQuickCreate, effectiveCoverage?.kind, effectiveCoverage?.id, openEntityDetail]);

  const openQuickCreate = useCallback((prefill?: QuickCreatePrefill | null) => {
    if (!activeProject) return;
    onOpenPanelRef.current?.();
    setIsOpen(true);
    setQuickCreatePrefill(prefill ?? null);
    setQuickCreateDirty(false);
    setPanelView("create");
  }, [activeProject]);

  const performExpandToFullCodex = useCallback((eventId?: string) => {
    if (!activeProject || !scopeInput || !profileId) return;
    const goExpand = () => {
      const listScrollTop = listScrollRef.current?.scrollTop ?? 0;
      if (!isExpandedRoute) {
        const currentHref = `${pathname}${search}`;
        setOriginHref(currentHref);
        saveCodexOrigin(profileId, currentHref);
        if (isEditorRoute && captureEditorAnchorRef.current) {
          const anchor = captureEditorAnchorRef.current();
          if (anchor) saveEditorReturnAnchor(anchor);
        }
        saveCodexPanelReturn({
          profileId,
          projectKey: projectRouteKey(activeProject),
          query,
          entityTypeFilter,
          favoritesOnly,
          statusFilter,
          coverageKind: effectiveCoverage?.kind ?? null,
          coverageId: effectiveCoverage?.id ?? null,
          selectedEntityId,
          panelView,
          listScrollTop,
          wasOpen: true,
        });
      }
      const hasSearchOrFilter = Boolean(
        query.trim()
        || (entityTypeFilter && entityTypeFilter !== "all")
        || favoritesOnly
        || statusFilter.trim(),
      );
      if (hasSearchOrFilter) {
        saveCodexExpandHandoff({
          profileId,
          projectKey: projectRouteKey(activeProject),
          ownerKey: toOwnerKey(tree?.owner ?? searchState.owner),
          query: query.trim(),
          entityTypeFilter: entityTypeFilter || "all",
          favoritesOnly,
          statusFilter: statusFilter.trim(),
          coverageKind: effectiveCoverage?.kind ?? null,
          coverageId: effectiveCoverage?.id ?? null,
          selectedEntityId,
          listScrollTop,
        });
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
      if (hasSearchOrFilter) {
        navigate(codexHref(targetProject, entityTypeFilter || "all", "entries"));
        return;
      }
      navigate(codexHref(targetProject, "all", "overview"));
    };

    if (isEditorRoute && saveEditorRef.current) {
      void saveEditorRef.current().then((saved) => {
        if (saved) goExpand();
      });
    } else {
      goExpand();
    }
  }, [
    activeProject, scopeInput, profileId, isExpandedRoute, pathname, search, isEditorRoute,
    query, entityTypeFilter, favoritesOnly, statusFilter, effectiveCoverage?.kind,
    effectiveCoverage?.id, selectedEntityId, panelView, tree?.owner, searchState.owner, navigate,
  ]);

  const expandToFullCodex = useCallback((eventId?: string) => {
    requestLeaveQuickCreate(() => performExpandToFullCodex(eventId));
  }, [requestLeaveQuickCreate, performExpandToFullCodex]);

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
      if (!canOpenCodex || isExpandedRoute) return;
      event.preventDefault();
      if (isOpen) closePanel();
      else openPanel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut, canOpenCodex, isExpandedRoute, isOpen, closePanel, openPanel]);

  const isLinkedToActiveChapter = useCallback(
    (entityId: string) => Boolean(plotMetadata?.linked_entity_ids.includes(entityId) || plotMetadata?.pov_entity_id === entityId || plotMetadata?.location_entity_id === entityId),
    [plotMetadata],
  );

  const registerQuickCreateReset = useCallback((fn: (() => void) | null) => {
    discardResetRef.current = fn;
  }, []);

  const registerEditorCallbacks = useCallback((onOpen: (() => void) | null, onClose: (() => void) | null) => {
    onOpenPanelRef.current = onOpen;
    beforeCloseRef.current = onClose;
  }, []);

  const registerEditorSession = useCallback((
    captureAnchor: (() => EditorReturnAnchor | null) | null,
    saveNow: (() => Promise<boolean>) | null,
  ) => {
    captureEditorAnchorRef.current = captureAnchor;
    saveEditorRef.current = saveNow;
  }, []);

  const projectName = tree?.opened_project.name ?? null;
  const ownerLabel = tree?.owner_label ?? null;
  const isArchived = Boolean(tree?.owner.is_archived || tree?.opened_project.is_archived);
  const resolvedEmpty = Boolean(!scopeInput && emptyCodexScope);

  return {
    profileId, activeProject, routeProject, canOpenCodex, needsProjectChoice, isTransientProject,
    selectTransientProject, clearTransientProject,
    projectName, ownerLabel, isArchived, scopeInput, ownerScope,
    isEditorRoute, isExpandedRoute, originHref, clearOriginHref: () => { setOriginHref(null); clearCodexOrigin(); }, resolvedEmpty,
    isOpen, openPanel, closePanel, toggleFromSidebar,
    panelView, setPanelView, query, setQuery,
    selectedEntityId, setSelectedEntityId, openEntityDetail,
    entityTypeFilter, setEntityTypeFilter, favoritesOnly, setFavoritesOnly,
    statusFilter, setStatusFilter, clearFilters,
    quickCreatePrefill, setQuickCreatePrefill, openQuickCreate, openLookupFromSelection,
    quickCreateDirty, setQuickCreateDirty, quickCreateBusy, setQuickCreateBusy,
    discardPromptOpen, requestLeaveQuickCreate, confirmDiscardQuickCreate, cancelDiscardQuickCreate,
    registerQuickCreateReset,
    listScrollRef,
    tree,
    items: searchState.items,
    favoriteItems: searchState.favorites,
    recentItems: searchState.recentItems,
    totalCount: searchState.totalCount,
    hasMore: searchState.hasMore,
    isLoadingMore: searchState.isLoadingMore,
    loadMore: searchState.loadMore,
    hasLoaded: searchState.hasLoaded,
    hasAnyFilter: searchState.hasAnyFilter,
    types: typesState.types,
    isLoading: treeRes.isLoading || searchState.isLoading,
    error: treeRes.error || searchState.error,
    effectiveCoverage, isManualCoverage: Boolean(manualCoverage),
    setCoverage, resetCoverage,
    panelWidth, setPanelWidthLocal, saveWidth, shortcut,
    announcement, disabledHintOpen, setDisabledHintOpen,
    expandToFullCodex, refresh,
    isLinkedToActiveChapter, toggleLinkToActiveChapter, linkBusy, linkError,
    registerEditorCallbacks,
    registerEditorSession,
  };
}

export type CodexPanelStore = ReturnType<typeof useCodexPanelStore>;
