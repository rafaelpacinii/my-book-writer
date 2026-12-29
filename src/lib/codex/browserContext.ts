import type { Book } from "@/types/book";
import type { Chapter } from "@/types/chapter";
import type { BookSeries } from "@/types/series";
import type { Universe } from "@/types/universe";
import type { ChapterPlotMetadata, TimelineEvent } from "@/types/worldbuilding";
import type {
  BookWritingResume,
  BookWritingResumeStatus,
  CodexCategoryInput,
  CodexContextTree,
  CodexContextTreeNode,
  CodexCoverageRef,
  CodexEntity,
  CodexEntityView,
  CodexEntityWorkLinks,
  CodexPanelPreferences,
  CodexProjectRef,
  CodexScope,
  CodexScopeInput,
  ContextualCodexEntity,
  ContextualCodexQueryInput,
  ContextualCodexResult,
  QuickCreateCodexEntityInput,
  RecordWritingResumeInput,
  SaveCodexPanelPreferencesInput,
  SetCodexWorkLinksInput,
} from "@/types/codex";
import { transaction } from "@/lib/codex/browser";
import { ensurePresets } from "@/lib/codex/presets";
import { assertProfile, resolveScope, TIMELINE_STORAGE_KEY } from "@/lib/codex/scopes";
import { localRows, type CodexStore } from "@/lib/codex/storage";
import { findEntity, replaceStructure, sheet } from "@/lib/codex/structure";
import { ensureSystemEntityTypes } from "@/lib/codex/types";
import { codexKinds, label, optionalText, writable } from "@/lib/codex/validation";
import { invalid, missing } from "@/lib/codex/errors";
import { normalizeCodexSearch } from "@/utils/codexHub";
import { uuidV7 } from "@/utils/uuidV7";

interface WorldStateMirror {
  plotByChapter?: Record<string, ChapterPlotMetadata>;
  dailyGoalByProfile?: Record<string, number>;
  bookGoalByKey?: Record<string, number>;
  dailyWordsByKey?: Record<string, number>;
  timeline?: TimelineEvent[];
  [key: string]: unknown;
}

function readWorldState(): WorldStateMirror {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TIMELINE_STORAGE_KEY);
    return raw ? JSON.parse(raw) as WorldStateMirror : {};
  } catch {
    return {};
  }
}

function writeWorldState(state: WorldStateMirror) {
  localStorage.setItem(TIMELINE_STORAGE_KEY, JSON.stringify(state));
}

function countWordsInContent(contentJson: string): number {
  try {
    const parsed = JSON.parse(contentJson) as unknown;
    const chunks: string[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (typeof obj.text === "string") chunks.push(obj.text);
      if (Array.isArray(obj.blocks)) obj.blocks.forEach(walk);
      if (Array.isArray(obj.content)) obj.content.forEach(walk);
    };
    walk(parsed);
    const words = chunks.join(" ").trim().split(/\s+/).filter(Boolean);
    return words.length;
  } catch {
    return 0;
  }
}

function ownerData(owner: CodexScope) {
  const books = localRows<Book>("my_book_writer_books").filter((b) => b.profile_id === owner.profile_id);
  const series = localRows<BookSeries>("my_book_writer_series").filter((s) => s.profile_id === owner.profile_id);
  const universes = localRows<Universe>("my_book_writer_universes").filter((u) => u.profile_id === owner.profile_id);
  const chapters = localRows<Chapter>("my_book_writer_chapters");

  if (owner.universe_id) {
    const activeSeries = series
      .filter((s) => !s.deleted_at && s.universe_id === owner.universe_id)
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const seriesIds = new Set(activeSeries.map((s) => s.id));
    const activeBooks = books
      .filter((b) => !b.deleted_at && (b.universe_id === owner.universe_id || (typeof b.series_id === "string" && seriesIds.has(b.series_id))))
      .map((b) => ({ ...b, series_id: b.series_id && seriesIds.has(b.series_id) ? b.series_id : null }));
    const label = universes.find((u) => u.id === owner.universe_id)?.name ?? "Códice";
    return { books: activeBooks, series: activeSeries, chapters, ownerLabel: label };
  }
  if (owner.series_id) {
    const activeSeries = series.filter((s) => s.id === owner.series_id);
    const activeBooks = books.filter((b) => !b.deleted_at && b.series_id === owner.series_id);
    return { books: activeBooks, series: activeSeries, chapters, ownerLabel: activeSeries[0]?.name ?? "Série" };
  }
  const ownBook = books.filter((b) => b.id === owner.book_id);
  return { books: ownBook, series: [], chapters, ownerLabel: ownBook[0]?.title ?? "Livro" };
}

function projectRef(store: CodexStore, input: CodexScopeInput): CodexProjectRef {
  const books = localRows<Book>("my_book_writer_books");
  const series = localRows<BookSeries>("my_book_writer_series");
  const universes = localRows<Universe>("my_book_writer_universes");
  if (input.book_id) {
    const b = books.find((item) => item.id === input.book_id && item.profile_id === input.profile_id);
    if (b) return { kind: "book", id: b.id, name: b.title, is_archived: Boolean(b.deleted_at) };
    const ctx = store.contexts.find((c) => c.id === input.book_id && c.kind === "book" && c.profile_id === input.profile_id);
    if (ctx) return { kind: "book", id: ctx.id, name: ctx.name, is_archived: true };
    missing("Projeto não encontrado neste perfil");
  }
  if (input.series_id) {
    const s = series.find((item) => item.id === input.series_id && item.profile_id === input.profile_id);
    if (s) return { kind: "series", id: s.id, name: s.name, is_archived: Boolean(s.deleted_at) };
    const ctx = store.contexts.find((c) => c.id === input.series_id && c.kind === "series" && c.profile_id === input.profile_id);
    if (ctx) return { kind: "series", id: ctx.id, name: ctx.name, is_archived: true };
    missing("Projeto não encontrado neste perfil");
  }
  if (input.universe_id) {
    const u = universes.find((item) => item.id === input.universe_id && item.profile_id === input.profile_id);
    if (u) return { kind: "universe", id: u.id, name: u.name, is_archived: Boolean(u.deleted_at) };
    const ctx = store.contexts.find((c) => c.id === input.universe_id && c.kind === "universe" && c.profile_id === input.profile_id);
    if (ctx) return { kind: "universe", id: ctx.id, name: ctx.name, is_archived: true };
    missing("Projeto não encontrado neste perfil");
  }
  invalid("Escolha apenas um livro, série ou universo.");
}

function scopedEntities(store: CodexStore, owner: CodexScope): CodexEntity[] {
  return store.entities.filter(
    (e) => e.profile_id === owner.profile_id
      && e.book_id === owner.book_id
      && e.universe_id === owner.universe_id
      && (e.series_id ?? null) === (owner.series_id ?? null)
      && !e.deleted_at,
  );
}

function buildMemberships(store: CodexStore, owner: CodexScope, entities: CodexEntity[], chapters: Chapter[], books: Book[]) {
  const validIds = new Set(entities.map((e) => e.id));
  const activeBookIds = new Set(books.filter((b) => !b.deleted_at).map((b) => b.id));
  const chapterToBook = new Map<string, string>();
  for (const ch of chapters) {
    if (!ch.deleted_at && activeBookIds.has(ch.book_id)) chapterToBook.set(ch.id, ch.book_id);
  }
  const explicitBooks = new Map<string, Set<string>>();
  const explicitSeries = new Map<string, Set<string>>();
  const narrativeBooks = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, val: string) => {
    let set = map.get(key);
    if (!set) { set = new Set(); map.set(key, set); }
    set.add(val);
  };
  for (const link of (store.workLinks ??= [])) {
    if (link.profile_id !== owner.profile_id || !validIds.has(link.entity_id)) continue;
    if (link.book_id) add(explicitBooks, link.entity_id, link.book_id);
    if (link.series_id) add(explicitSeries, link.entity_id, link.series_id);
  }
  const world = readWorldState();
  for (const [chapterId, meta] of Object.entries(world.plotByChapter ?? {})) {
    const bid = chapterToBook.get(chapterId);
    if (!bid) continue;
    for (const eid of [meta.pov_entity_id, meta.location_entity_id, ...(meta.linked_entity_ids ?? [])]) {
      if (eid && validIds.has(eid)) add(narrativeBooks, eid, bid);
    }
  }
  for (const event of world.timeline ?? []) {
    if (event.deleted_at || event.profile_id !== owner.profile_id || !event.chapter_id) continue;
    const bid = chapterToBook.get(event.chapter_id);
    if (!bid) continue;
    try {
      const ids = JSON.parse(event.entity_ids_json) as unknown;
      if (Array.isArray(ids)) {
        for (const eid of ids) {
          if (typeof eid === "string" && validIds.has(eid)) add(narrativeBooks, eid, bid);
        }
      }
    } catch { /* ignore invalid json */ }
  }
  return { explicitBooks, explicitSeries, narrativeBooks };
}

function chapterEntitySet(chapterId: string, validIds: Set<string>, profileId: string): Set<string> {
  const result = new Set<string>();
  const world = readWorldState();
  const meta = world.plotByChapter?.[chapterId];
  if (meta) {
    for (const eid of [meta.pov_entity_id, meta.location_entity_id, ...(meta.linked_entity_ids ?? [])]) {
      if (eid && validIds.has(eid)) result.add(eid);
    }
  }
  for (const event of world.timeline ?? []) {
    if (event.deleted_at || event.profile_id !== profileId || event.chapter_id !== chapterId) continue;
    try {
      const ids = JSON.parse(event.entity_ids_json) as unknown;
      if (Array.isArray(ids)) {
        for (const eid of ids) if (typeof eid === "string" && validIds.has(eid)) result.add(eid);
      }
    } catch { /* ignore invalid json */ }
  }
  return result;
}

function inBook(id: string, bookId: string, explicitBooks: Map<string, Set<string>>, narrativeBooks: Map<string, Set<string>>) {
  return Boolean(explicitBooks.get(id)?.has(bookId) || narrativeBooks.get(id)?.has(bookId));
}

function defaultCoverage(opened: CodexProjectRef, owner: CodexScope, ownerLabel: string): CodexCoverageRef {
  if (opened.kind === "book") return { kind: "book", id: opened.id, label: opened.name };
  if (opened.kind === "series" && owner.universe_id) return { kind: "series", id: opened.id, label: opened.name };
  if (owner.universe_id) return { kind: "universe", id: owner.universe_id, label: ownerLabel };
  if (owner.series_id) return { kind: "series", id: owner.series_id, label: ownerLabel };
  return { kind: "book", id: owner.book_id ?? "", label: ownerLabel };
}

function fieldPreviewMap(store: CodexStore, entities: CodexEntity[]): Map<string, string> {
  const validIds = new Set(entities.map((e) => e.id));
  const catToEntity = new Map<string, string>();
  for (const cat of store.categories) {
    if (!cat.deleted_at && validIds.has(cat.entity_id)) catToEntity.set(cat.id, cat.entity_id);
  }
  const map = new Map<string, string>();
  for (const field of store.fields) {
    if (field.deleted_at) continue;
    if (field.field_type !== "short_text" && field.field_type !== "long_text" && field.field_type !== "tags") continue;
    const eid = catToEntity.get(field.category_id);
    if (!eid) continue;
    let text = "";
    try {
      const parsed = JSON.parse(field.value_json) as unknown;
      if (typeof parsed === "string") text = parsed.trim();
      else if (Array.isArray(parsed)) text = parsed.filter((v) => typeof v === "string").join(" ");
    } catch { /* ignore */ }
    if (!text) continue;
    const prev = map.get(eid) ?? "";
    if (prev.length < 4000) map.set(eid, prev ? `${prev} ${text}` : text);
  }
  return map;
}

export const browserResolveContextTree = (input: CodexScopeInput, chapterId?: string | null): CodexContextTree =>
  transaction((store) => {
    const opened = projectRef(store, input);
    const owner = resolveScope(store, input);
    const { books, series, chapters, ownerLabel } = ownerData(owner);
    const entities = scopedEntities(store, owner);
    const { explicitBooks, explicitSeries, narrativeBooks } = buildMemberships(store, owner, entities, chapters, books);
    const activeChapterRow = opened.kind === "book" && chapterId
      ? chapters.find((c) => c.id === chapterId && c.book_id === opened.id && !c.deleted_at)
      : undefined;
    const countBook = (bid: string) => entities.filter((e) => inBook(e.id, bid, explicitBooks, narrativeBooks)).length;
    const countSeries = (sid: string) => {
      const sBooks = books.filter((b) => b.series_id === sid).map((b) => b.id);
      return entities.filter((e) => explicitSeries.get(e.id)?.has(sid) || sBooks.some((bid) => inBook(e.id, bid, explicitBooks, narrativeBooks))).length;
    };
    let root: CodexContextTreeNode;
    if (owner.universe_id) {
      const children: CodexContextTreeNode[] = series.map((s) => ({
        kind: "series", id: s.id, name: s.name, entity_count: countSeries(s.id),
        series_volume: null, is_archived: Boolean(s.deleted_at),
        children: books.filter((b) => b.series_id === s.id).map((b) => ({
          kind: "book", id: b.id, name: b.title, entity_count: countBook(b.id),
          series_volume: b.series_volume ?? null, is_archived: Boolean(b.deleted_at), children: [],
        })),
      }));
      for (const b of books.filter((item) => !item.series_id)) {
        children.push({
          kind: "book", id: b.id, name: b.title, entity_count: countBook(b.id),
          series_volume: b.series_volume ?? null, is_archived: Boolean(b.deleted_at), children: [],
        });
      }
      root = { kind: "universe", id: owner.universe_id, name: ownerLabel, entity_count: entities.length, series_volume: null, is_archived: owner.is_archived, children };
    } else if (owner.series_id) {
      root = {
        kind: "series", id: owner.series_id, name: ownerLabel, entity_count: entities.length,
        series_volume: null, is_archived: owner.is_archived,
        children: books.map((b) => ({
          kind: "book", id: b.id, name: b.title, entity_count: countBook(b.id),
          series_volume: b.series_volume ?? null, is_archived: Boolean(b.deleted_at), children: [],
        })),
      };
    } else {
      root = { kind: "book", id: owner.book_id ?? "", name: ownerLabel, entity_count: entities.length, series_volume: null, is_archived: owner.is_archived, children: [] };
    }
    return {
      opened_project: opened,
      owner,
      owner_label: ownerLabel,
      default_coverage: defaultCoverage(opened, owner, ownerLabel),
      active_chapter: activeChapterRow ? { id: activeChapterRow.id, title: activeChapterRow.title, position: activeChapterRow.position } : null,
      root,
    };
  });

export const browserListContextualEntities = (input: ContextualCodexQueryInput): ContextualCodexResult =>
  transaction((store) => {
    const opened = projectRef(store, input.scope);
    const owner = resolveScope(store, input.scope);
    ensureSystemEntityTypes(store, owner.profile_id);
    const { books, series, chapters, ownerLabel } = ownerData(owner);
    const def = defaultCoverage(opened, owner, ownerLabel);
    let coverageKind = (def.kind === "chapter" ? "book" : def.kind) as "book" | "series" | "universe";
    let coverageId = def.id;
    if (input.coverage_kind || input.coverage_id) {
      if (!input.coverage_kind || !input.coverage_id) invalid("Informe tipo e identificador da abrangência juntos.");
      const ok = (input.coverage_kind === "universe" && owner.universe_id === input.coverage_id)
        || (input.coverage_kind === "series" && (owner.series_id === input.coverage_id || series.some((s) => s.id === input.coverage_id)))
        || (input.coverage_kind === "book" && (owner.book_id === input.coverage_id || books.some((b) => b.id === input.coverage_id)));
      if (!ok) invalid("A abrangência selecionada não pertence ao acervo compartilhado atual.");
      coverageKind = input.coverage_kind;
      coverageId = input.coverage_id;
    }
    const entities = scopedEntities(store, owner).filter((e) => !input.kind || e.kind === input.kind);
    const { explicitBooks, explicitSeries, narrativeBooks } = buildMemberships(store, owner, entities, chapters, books);
    const activeChId = opened.kind === "book" && input.chapter_id && chapters.some((c) => c.id === input.chapter_id && c.book_id === opened.id && !c.deleted_at)
      ? input.chapter_id : null;
    const chIds = activeChId ? chapterEntitySet(activeChId, new Set(entities.map((e) => e.id)), owner.profile_id) : new Set<string>();
    const previews = fieldPreviewMap(store, entities);
    const typesById = new Map(store.entityTypes.filter((t) => t.profile_id === owner.profile_id && !t.deleted_at).map((t) => [t.id, t]));
    const seriesById = new Map(series.map((s) => [s.id, s.name]));
    const viewsById = new Map((store.entityViews ??= []).filter((v) => v.profile_id === owner.profile_id).map((v) => [v.entity_id, v.last_viewed_at]));
    const needle = normalizeCodexSearch((input.query ?? "").trim());
    const typeFilter = (input.entity_type_id ?? "").trim();
    const statusFilter = (input.status ?? "").trim();
    const entityIdsFilter = input.entity_ids
      ? new Set(input.entity_ids.map((id) => id.trim()).filter(Boolean))
      : null;
    const seriesBooks = new Set(coverageKind === "series" ? books.filter((b) => b.series_id === coverageId).map((b) => b.id) : []);

    const seen = new Set<string>();
    const ranked: Array<{ tier: number; score: number; name: string; item: ContextualCodexEntity }> = [];
    for (const entity of entities) {
      if (seen.has(entity.id)) continue;
      seen.add(entity.id);
      if (entityIdsFilter && !entityIdsFilter.has(entity.id)) continue;
      const etype = entity.entity_type_id ? typesById.get(entity.entity_type_id) : undefined;
      if (typeFilter && entity.entity_type_id !== typeFilter && etype?.slug !== typeFilter && entity.kind !== typeFilter) continue;
      if (input.favorites_only && !entity.is_favorite) continue;
      if (statusFilter && (entity.status ?? "").trim() !== statusFilter) continue;
      const inActiveChapter = chIds.has(entity.id);
      const inCoverage = coverageKind === "universe"
        || (coverageKind === "series" && (owner.series_id === coverageId || Boolean(explicitSeries.get(entity.id)?.has(coverageId)) || [...seriesBooks].some((bid) => inBook(entity.id, bid, explicitBooks, narrativeBooks))))
        || (coverageKind === "book" && (owner.book_id === coverageId || inBook(entity.id, coverageId, explicitBooks, narrativeBooks)));
      const preview = previews.get(entity.id) ?? "";
      let score = 0;
      if (needle) {
        const normName = normalizeCodexSearch(entity.name);
        if (normName === needle) score = 0;
        else if (normName.startsWith(needle)) score = 1;
        else if (normName.includes(needle)) score = 2;
        else {
          const hay = normalizeCodexSearch([entity.role, entity.summary, entity.status, entity.archetype, entity.tags_json, etype?.name, etype?.plural_name, preview].filter(Boolean).join(" "));
          if (!hay.includes(needle)) continue;
          score = 3;
        }
      }
      const labels: string[] = [];
      for (const b of books) {
        if (!inBook(entity.id, b.id, explicitBooks, narrativeBooks)) continue;
        const sName = b.series_id ? seriesById.get(b.series_id) : undefined;
        const lbl = sName ? `${sName} · ${b.title}` : b.title;
        if (!labels.includes(lbl)) labels.push(lbl);
      }
      for (const sid of explicitSeries.get(entity.id) ?? []) {
        const lbl = seriesById.get(sid);
        if (lbl && !labels.includes(lbl)) labels.push(lbl);
      }
      if (!labels.length && owner.universe_id) labels.push(ownerLabel);
      ranked.push({
        tier: inActiveChapter ? 0 : inCoverage ? 1 : 2,
        score,
        name: normalizeCodexSearch(entity.name),
        item: {
          entity,
          entity_type_name: etype?.name ?? null,
          entity_type_icon: etype?.icon ?? null,
          match_tier: inActiveChapter ? "chapter" : inCoverage ? "coverage" : "rest_of_owner",
          in_active_chapter: inActiveChapter,
          in_coverage: inCoverage,
          explicit_book_ids: [...(explicitBooks.get(entity.id) ?? [])].sort(),
          explicit_series_ids: [...(explicitSeries.get(entity.id) ?? [])].sort(),
          narrative_book_ids: [...(narrativeBooks.get(entity.id) ?? [])].sort(),
          context_labels: labels,
          last_viewed_at: viewsById.get(entity.id) ?? null,
          searchable_fields_preview: preview.slice(0, 240),
        },
      });
    }
    ranked.sort((a, b) => a.tier - b.tier || a.score - b.score || a.name.localeCompare(b.name, "pt-BR") || a.item.entity.id.localeCompare(b.item.entity.id));
    const offset = Math.max(0, input.offset ?? 0);
    const limit = Math.min(500, Math.max(1, input.limit ?? 200));
    return { owner, coverage_kind: coverageKind, coverage_id: coverageId, total_count: ranked.length, items: ranked.slice(offset, offset + limit).map((r) => r.item) };
  });

export const browserListEntityWorkLinks = (scopeInput: CodexScopeInput, entityId: string): CodexEntityWorkLinks =>
  transaction((store) => {
    const owner = resolveScope(store, scopeInput);
    const entity = findEntity(store, owner, entityId);
    const { books, chapters } = ownerData(owner);
    const { explicitBooks, explicitSeries, narrativeBooks } = buildMemberships(store, owner, [entity], chapters, books);
    return {
      entity_id: entity.id,
      explicit_book_ids: [...(explicitBooks.get(entity.id) ?? [])].sort(),
      explicit_series_ids: [...(explicitSeries.get(entity.id) ?? [])].sort(),
      narrative_book_ids: [...(narrativeBooks.get(entity.id) ?? [])].sort(),
      origin_book_id: entity.origin_book_id ?? null,
      origin_series_id: entity.origin_series_id ?? null,
    };
  });

export const browserSetEntityWorkLinks = (scopeInput: CodexScopeInput, entityId: string, input: SetCodexWorkLinksInput): CodexEntityWorkLinks =>
  transaction((store) => {
    const owner = resolveScope(store, scopeInput);
    writable(owner);
    const entity = findEntity(store, owner, entityId);
    const { books, series, chapters } = ownerData(owner);
    const validBooks = new Set(books.map((b) => b.id));
    const validSeries = new Set(series.map((s) => s.id));
    const bookIds = [...new Set(input.book_ids.map((id) => id.trim()).filter(Boolean))];
    const seriesIds = [...new Set(input.series_ids.map((id) => id.trim()).filter(Boolean))];
    if (bookIds.some((id) => !validBooks.has(id))) invalid("O livro selecionado não pertence ao acervo desta ficha.");
    if (seriesIds.some((id) => !validSeries.has(id))) invalid("A série selecionada não pertence ao acervo desta ficha.");
    const workLinks = (store.workLinks ??= []);
    store.workLinks = workLinks.filter((w) => !(w.profile_id === owner.profile_id && w.entity_id === entityId));
    const now = new Date().toISOString();
    for (const book_id of bookIds) store.workLinks.push({ id: uuidV7(), profile_id: owner.profile_id, entity_id: entityId, book_id, series_id: null, created_at: now });
    for (const series_id of seriesIds) store.workLinks.push({ id: uuidV7(), profile_id: owner.profile_id, entity_id: entityId, book_id: null, series_id, created_at: now });
    const { narrativeBooks } = buildMemberships(store, owner, [entity], chapters, books);
    return {
      entity_id: entity.id,
      explicit_book_ids: [...bookIds].sort(),
      explicit_series_ids: [...seriesIds].sort(),
      narrative_book_ids: [...(narrativeBooks.get(entity.id) ?? [])].sort(),
      origin_book_id: entity.origin_book_id ?? null,
      origin_series_id: entity.origin_series_id ?? null,
    };
  });

export const browserRecordEntityView = (scopeInput: CodexScopeInput, entityId: string): CodexEntityView | null =>
  transaction((store) => {
    const opened = projectRef(store, scopeInput);
    const owner = resolveScope(store, scopeInput);
    findEntity(store, owner, entityId);
    if (owner.is_archived) return null;
    const now = new Date().toISOString();
    const entityViews = (store.entityViews ??= []);
    const existing = entityViews.find((v) => v.profile_id === owner.profile_id && v.entity_id === entityId);
    if (existing) {
      existing.last_viewed_at = now;
      existing.view_count += 1;
      existing.last_project_kind = opened.kind;
      existing.last_project_id = opened.id;
      return existing;
    }
    const view: CodexEntityView = { profile_id: owner.profile_id, entity_id: entityId, last_viewed_at: now, view_count: 1, last_project_kind: opened.kind, last_project_id: opened.id };
    entityViews.push(view);
    return view;
  });

export const browserListRecentViews = (scopeInput: CodexScopeInput, limit?: number | null): CodexEntityView[] =>
  transaction((store) => {
    const owner = resolveScope(store, scopeInput);
    const validIds = new Set(scopedEntities(store, owner).map((e) => e.id));
    const max = Math.min(50, Math.max(1, limit ?? 10));
    return (store.entityViews ??= [])
      .filter((v) => v.profile_id === owner.profile_id && validIds.has(v.entity_id))
      .sort((a, b) => b.last_viewed_at.localeCompare(a.last_viewed_at) || a.entity_id.localeCompare(b.entity_id))
      .slice(0, max);
  });

const MAX_QUICK_CREATE_CACHE = 512;
const quickCreateIdempotencyCache = new Map<string, string>();

function rememberQuickCreate(key: string, entityId: string) {
  if (quickCreateIdempotencyCache.size >= MAX_QUICK_CREATE_CACHE) {
    const oldest = quickCreateIdempotencyCache.keys().next().value;
    if (oldest !== undefined) quickCreateIdempotencyCache.delete(oldest);
  }
  quickCreateIdempotencyCache.set(key, entityId);
}

export const browserQuickCreateEntity = (input: QuickCreateCodexEntityInput) => {
  const reqId = (input.client_request_id ?? "").trim();
  const cacheKey = reqId ? `${input.scope.profile_id}\0${reqId}` : "";
  const created = transaction((store) => {
    const worldSnapshot = localStorage.getItem(TIMELINE_STORAGE_KEY);
    try {
      const owner = resolveScope(store, input.scope);
      writable(owner);
      if (cacheKey) {
        const existingId = quickCreateIdempotencyCache.get(cacheKey);
        if (existingId) {
          try {
            return sheet(store, owner, existingId);
          } catch {
            // Entity was deleted or moved; proceed to create a new record.
          }
        }
      }
      const name = label(input.name);
      const summary = input.summary !== undefined && input.summary !== null ? optionalText(input.summary) : null;
      ensurePresets(store, owner.profile_id);
      ensureSystemEntityTypes(store, owner.profile_id);
      const resolvedType = input.entity_type_id
        ? store.entityTypes.find((t) => t.id === input.entity_type_id && t.profile_id === owner.profile_id && !t.deleted_at)
        : store.entityTypes.find((t) => t.slug === input.kind && t.profile_id === owner.profile_id && !t.deleted_at);
      if (!resolvedType) missing("Tipo de ficha não encontrado neste perfil");
      if (!codexKinds.includes(resolvedType.family)) invalid("Tipo de ficha inválido");
      const template = store.templates.find((t) => t.profile_id === owner.profile_id && !t.deleted_at
        && (input.template_id ? t.id === input.template_id : resolvedType.default_template_id ? t.id === resolvedType.default_template_id : t.kind === resolvedType.family && Boolean(t.preset_key)));
      if (!template) missing("Modelo não encontrado neste perfil");
      const { books, series, chapters } = ownerData(owner);
      const validBookIds = new Set(books.filter((b) => !b.deleted_at).map((b) => b.id));
      const validSeriesIds = new Set(series.filter((s) => !s.deleted_at).map((s) => s.id));
      if (input.associate_book_id && !validBookIds.has(input.associate_book_id)) invalid("O livro informado para associação não pertence a este acervo.");
      if (input.associate_series_id && !validSeriesIds.has(input.associate_series_id)) invalid("A série informada para associação não pertence a este acervo.");
      if (input.link_chapter_id && !chapters.some((c) => c.id === input.link_chapter_id && !c.deleted_at && validBookIds.has(c.book_id))) {
        invalid("O capítulo selecionado não está disponível neste acervo.");
      }
      const now = new Date().toISOString();
      const id = uuidV7();
      const position = Math.max(-1, ...scopedEntities(store, owner).map((e) => e.position)) + 1;
      store.entities.push({
        id, profile_id: owner.profile_id, book_id: owner.book_id, universe_id: owner.universe_id,
        series_id: owner.series_id, origin_book_id: owner.origin_book_id, origin_series_id: owner.origin_series_id,
        kind: resolvedType.family, entity_type_id: resolvedType.id, is_favorite: false, name, position,
        summary, role: null, status: null, archetype: null, tags_json: "[]",
        created_at: now, updated_at: now, deleted_at: null,
      });
      replaceStructure(store, owner, id, JSON.parse(template.schema_json) as CodexCategoryInput[]);
      const workLinks = (store.workLinks ??= []);
      if (input.associate_book_id) workLinks.push({ id: uuidV7(), profile_id: owner.profile_id, entity_id: id, book_id: input.associate_book_id, series_id: null, created_at: now });
      if (input.associate_series_id) workLinks.push({ id: uuidV7(), profile_id: owner.profile_id, entity_id: id, book_id: null, series_id: input.associate_series_id, created_at: now });
      if (input.link_chapter_id) {
        const world = readWorldState();
        world.plotByChapter ??= {};
        const prev = world.plotByChapter[input.link_chapter_id] ?? { chapter_id: input.link_chapter_id, plot_status: "draft", plot_act: "Ato 1", synopsis: "", pov_entity_id: null, location_entity_id: null, linked_entity_ids: [], updated_at: now };
        if (!prev.linked_entity_ids.includes(id)) prev.linked_entity_ids = [...prev.linked_entity_ids, id];
        prev.updated_at = now;
        world.plotByChapter[input.link_chapter_id] = prev;
        writeWorldState(world);
      }
      return sheet(store, owner, id);
    } catch (error) {
      if (worldSnapshot !== null) localStorage.setItem(TIMELINE_STORAGE_KEY, worldSnapshot);
      else localStorage.removeItem(TIMELINE_STORAGE_KEY);
      throw error;
    }
  });
  if (cacheKey) rememberQuickCreate(cacheKey, created.entity.id);
  return created;
};

function resumeStatusFor(store: CodexStore, profileId: string, bookId: string): BookWritingResumeStatus | null {
  const book = localRows<Book>("my_book_writer_books").find((b) => b.id === bookId && b.profile_id === profileId && !b.deleted_at);
  if (!book) return null;
  const chapters = localRows<Chapter>("my_book_writer_chapters")
    .filter((c) => c.book_id === book.id && !c.deleted_at)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const wordCount = chapters.reduce((sum, ch) => sum + countWordsInContent(ch.content_json), 0);
  const resume = (store.writingResumes ??= []).find((r) => r.profile_id === profileId && r.book_id === book.id) ?? null;
  let chapter_id: string | null = null;
  let chapter_title: string | null = null;
  let chapter_status: BookWritingResumeStatus["chapter_status"] = "no_chapters";
  let fallback_chapter_id: string | null = null;
  if (resume?.chapter_id) {
    const ch = chapters.find((c) => c.id === resume.chapter_id);
    if (ch) { chapter_id = ch.id; chapter_title = ch.title; chapter_status = "valid"; }
    else if (chapters[0]) { chapter_status = "missing_chapter"; fallback_chapter_id = chapters[0].id; }
    else chapter_status = "no_chapters";
  } else if (chapters[0]) {
    chapter_id = chapters[0].id; chapter_title = chapters[0].title; chapter_status = "valid";
  }
  return { resume, book_id: book.id, book_title: book.title, book_updated_at: book.updated_at, book_word_count: wordCount, chapter_id, chapter_title, chapter_status, fallback_chapter_id };
}

export const browserRecordWritingResume = (input: RecordWritingResumeInput): BookWritingResume =>
  transaction((store) => {
    assertProfile(input.profile_id);
    const book = localRows<Book>("my_book_writer_books").find((b) => b.id === input.book_id && b.profile_id === input.profile_id && !b.deleted_at);
    if (!book) invalid("Não é possível registrar retomada em livro arquivado.");
    const chapter = input.chapter_id
      ? localRows<Chapter>("my_book_writer_chapters").find((c) => c.id === input.chapter_id && c.book_id === book.id && !c.deleted_at)
      : undefined;
    const now = new Date().toISOString();
    const record: BookWritingResume = {
      profile_id: input.profile_id, book_id: book.id, chapter_id: chapter?.id ?? null,
      scroll_offset: Math.max(0, input.scroll_offset ?? 0),
      selection_start: input.selection_start ?? null, selection_end: input.selection_end ?? null,
      selection_direction: input.selection_direction ?? null, view_mode: input.view_mode ?? "continuous",
      last_opened_at: now, updated_at: now,
    };
    const resumes = (store.writingResumes ??= []);
    const idx = resumes.findIndex((r) => r.profile_id === input.profile_id && r.book_id === book.id);
    if (idx < 0) resumes.push(record);
    else resumes[idx] = record;
    return record;
  });

export const browserGetBookWritingResume = (profileId: string, bookId: string): BookWritingResumeStatus | null =>
  transaction((store) => {
    assertProfile(profileId);
    return resumeStatusFor(store, profileId, bookId);
  });

export const browserGetLatestWritingResume = (profileId: string): BookWritingResumeStatus | null =>
  transaction((store) => {
    assertProfile(profileId);
    const books = localRows<Book>("my_book_writer_books").filter((b) => b.profile_id === profileId && !b.deleted_at);
    const activeIds = new Set(books.map((b) => b.id));
    const latestResume = (store.writingResumes ??= [])
      .filter((r) => r.profile_id === profileId && activeIds.has(r.book_id))
      .sort((a, b) => b.last_opened_at.localeCompare(a.last_opened_at) || a.book_id.localeCompare(b.book_id))[0];
    const bookId = latestResume?.book_id ?? books.sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))[0]?.id;
    return bookId ? resumeStatusFor(store, profileId, bookId) : null;
  });

const defaultPrefs = (profileId: string): CodexPanelPreferences => ({
  profile_id: profileId, is_open_by_default: false, panel_width: 340, density: "compact",
  shortcut: "Mod+Shift+K", secondary_fields_by_type: {}, updated_at: "",
});

export const browserGetPanelPreferences = (profileId: string): CodexPanelPreferences =>
  transaction((store) => {
    assertProfile(profileId);
    return (store.panelPreferences ??= []).find((p) => p.profile_id === profileId) ?? defaultPrefs(profileId);
  });

export const browserSavePanelPreferences = (input: SaveCodexPanelPreferencesInput): CodexPanelPreferences =>
  transaction((store) => {
    assertProfile(input.profile_id);
    const prefs = (store.panelPreferences ??= []);
    const current = prefs.find((p) => p.profile_id === input.profile_id) ?? defaultPrefs(input.profile_id);
    const panel_width = input.panel_width ?? current.panel_width;
    if (panel_width < 320 || panel_width > 384) invalid("A largura do painel deve ficar entre 320 e 384 px.");
    const density = input.density ?? current.density;
    if (density !== "compact" && density !== "editorial") invalid("Densidade do painel inválida.");
    const shortcut = (input.shortcut ?? current.shortcut).trim();
    if (!shortcut || shortcut.length > 64) invalid("Atalho inválido para o Códice.");
    const updated: CodexPanelPreferences = {
      profile_id: input.profile_id,
      is_open_by_default: input.is_open_by_default ?? current.is_open_by_default,
      panel_width, density, shortcut,
      secondary_fields_by_type: input.secondary_fields_by_type ?? current.secondary_fields_by_type,
      updated_at: new Date().toISOString(),
    };
    const idx = prefs.findIndex((p) => p.profile_id === input.profile_id);
    if (idx < 0) prefs.push(updated);
    else prefs[idx] = updated;
    return updated;
  });
