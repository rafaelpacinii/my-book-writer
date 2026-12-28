import { browserResolveScope } from "@/lib/codex/browser";
import { uuidV7 } from "@/utils/uuidV7";
import { countWords, parseChapterText } from "@/utils/chapterContent";
import type { Book } from "@/types/book";
import type { Chapter } from "@/types/chapter";
import type { CodexScopeInput } from "@/types/codex";
import type {
  ChapterPlotMetadata,
  CreateTimelineEventInput,
  EntityAppearance,
  TimelineEvent,
  UpdateChapterPlotInput,
  UpdateTimelineEventInput,
  UpdateWritingGoalsInput,
  WritingGoalsSummary,
} from "@/types/worldbuilding";

const STORAGE_KEY = "my_book_writer_worldbuilding_v1";
const BOOKS_KEY = "my_book_writer_books";
const CHAPTERS_KEY = "my_book_writer_chapters";

interface WorldStore {
  plotByChapter: Record<string, ChapterPlotMetadata>;
  dailyGoalByProfile: Record<string, number>;
  bookGoalByKey: Record<string, number>;
  dailyWordsByKey: Record<string, number>;
  timeline: TimelineEvent[];
}

function readStore(): WorldStore {
  if (typeof window === "undefined") {
    return { plotByChapter: {}, dailyGoalByProfile: {}, bookGoalByKey: {}, dailyWordsByKey: {}, timeline: [] };
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { plotByChapter: {}, dailyGoalByProfile: {}, bookGoalByKey: {}, dailyWordsByKey: {}, timeline: [] };
  }
  try {
    const p = JSON.parse(raw) as Partial<WorldStore>;
    return {
      plotByChapter: p.plotByChapter && typeof p.plotByChapter === "object" ? p.plotByChapter : {},
      dailyGoalByProfile: p.dailyGoalByProfile && typeof p.dailyGoalByProfile === "object" ? p.dailyGoalByProfile : {},
      bookGoalByKey: p.bookGoalByKey && typeof p.bookGoalByKey === "object" ? p.bookGoalByKey : {},
      dailyWordsByKey: p.dailyWordsByKey && typeof p.dailyWordsByKey === "object" ? p.dailyWordsByKey : {},
      timeline: Array.isArray(p.timeline) ? p.timeline : [],
    };
  } catch {
    return { plotByChapter: {}, dailyGoalByProfile: {}, bookGoalByKey: {}, dailyWordsByKey: {}, timeline: [] };
  }
}

function writeStore(store: WorldStore): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
}

function readLocalList<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function todayKey(profileId: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${profileId}:${y}-${m}-${d}`;
}

export function browserRecordChapterWords(bookId: string, previousJson: string, nextJson: string): void {
  const delta = countWords(parseChapterText(nextJson)) - countWords(parseChapterText(previousJson));
  if (delta <= 0) return;
  const book = readLocalList<Book>(BOOKS_KEY).find((b) => b.id === bookId && !b.deleted_at);
  if (!book) return;
  const store = readStore();
  const key = todayKey(book.profile_id);
  store.dailyWordsByKey[key] = (store.dailyWordsByKey[key] ?? 0) + delta;
  writeStore(store);
}

export function browserListBookPlotMetadata(bookId: string): ChapterPlotMetadata[] {
  const store = readStore();
  const chapters = readLocalList<Chapter>(CHAPTERS_KEY).filter((c) => c.book_id === bookId && !c.deleted_at);
  return chapters
    .map((c) => store.plotByChapter[c.id])
    .filter((item): item is ChapterPlotMetadata => Boolean(item));
}

export function browserUpdateChapterPlotMetadata(
  chapterId: string,
  input: UpdateChapterPlotInput,
): ChapterPlotMetadata {
  const store = readStore();
  const deduped = Array.from(new Set(input.linked_entity_ids.map((s) => s.trim()).filter(Boolean)));
  const saved: ChapterPlotMetadata = {
    chapter_id: chapterId,
    plot_status: input.plot_status,
    plot_act: input.plot_act.trim() || "Ato 1",
    synopsis: input.synopsis,
    pov_entity_id: input.pov_entity_id?.trim() || null,
    location_entity_id: input.location_entity_id?.trim() || null,
    linked_entity_ids: deduped,
    updated_at: new Date().toISOString(),
  };
  store.plotByChapter[chapterId] = saved;
  writeStore(store);
  return saved;
}

export function browserListEntityAppearances(
  scope: CodexScopeInput,
  entityId: string,
): EntityAppearance[] {
  browserResolveScope(scope);
  const store = readStore();
  const books = readLocalList<Book>(BOOKS_KEY).filter((b) => !b.deleted_at);
  const bookMap = new Map(books.map((b) => [b.id, b]));
  const chapters = readLocalList<Chapter>(CHAPTERS_KEY).filter((c) => !c.deleted_at);
  const results: EntityAppearance[] = [];
  for (const ch of chapters) {
    const book = bookMap.get(ch.book_id);
    if (!book) continue;
    const meta = store.plotByChapter[ch.id];
    if (!meta) continue;
    if (meta.pov_entity_id === entityId) {
      results.push({ book_id: book.id, book_title: book.title, chapter_id: ch.id, chapter_title: ch.title, chapter_position: ch.position, link_role: "pov" });
    }
    if (meta.location_entity_id === entityId) {
      results.push({ book_id: book.id, book_title: book.title, chapter_id: ch.id, chapter_title: ch.title, chapter_position: ch.position, link_role: "location" });
    }
    if (meta.linked_entity_ids.includes(entityId)) {
      results.push({ book_id: book.id, book_title: book.title, chapter_id: ch.id, chapter_title: ch.title, chapter_position: ch.position, link_role: "appearance" });
    }
  }
  return results.sort((a, b) => a.book_title.localeCompare(b.book_title, "pt-BR") || a.chapter_position - b.chapter_position);
}

export function browserGetWritingGoalsSummary(
  profileId: string,
  bookId?: string | null,
): WritingGoalsSummary {
  const store = readStore();
  const daily_word_goal = store.dailyGoalByProfile[profileId] ?? 0;
  const today_words = store.dailyWordsByKey[todayKey(profileId)] ?? 0;
  let book_word_goal = 0;
  let book_total_words = 0;
  if (bookId) {
    book_word_goal = store.bookGoalByKey[`${profileId}:${bookId}`] ?? 0;
    const chapters = readLocalList<Chapter>(CHAPTERS_KEY).filter((c) => c.book_id === bookId && !c.deleted_at);
    book_total_words = chapters.reduce((acc, ch) => acc + countWords(parseChapterText(ch.content_json)), 0);
  }
  return {
    profile_id: profileId,
    daily_word_goal,
    today_words,
    book_id: bookId ?? null,
    book_word_goal,
    book_total_words,
  };
}

export function browserUpdateWritingGoals(input: UpdateWritingGoalsInput): WritingGoalsSummary {
  const store = readStore();
  if (typeof input.daily_word_goal === "number") {
    store.dailyGoalByProfile[input.profile_id] = Math.max(0, Math.floor(input.daily_word_goal));
  }
  if (input.book_id && typeof input.book_word_goal === "number") {
    store.bookGoalByKey[`${input.profile_id}:${input.book_id}`] = Math.max(0, Math.floor(input.book_word_goal));
  }
  writeStore(store);
  return browserGetWritingGoalsSummary(input.profile_id, input.book_id);
}

function matchesScope(event: TimelineEvent, resolved: ReturnType<typeof browserResolveScope>): boolean {
  if (event.deleted_at || event.profile_id !== resolved.profile_id) return false;
  return resolved.series_id ? event.series_id === resolved.series_id
    : resolved.universe_id ? event.universe_id === resolved.universe_id : event.book_id === resolved.book_id;
}

export function browserListTimelineEvents(scope: CodexScopeInput): TimelineEvent[] {
  const resolved = browserResolveScope(scope);
  return readStore()
    .timeline.filter((e) => matchesScope(e, resolved))
    .sort((a, b) => a.event_order - b.event_order || a.id.localeCompare(b.id));
}

export function browserCreateTimelineEvent(
  scope: CodexScopeInput,
  input: CreateTimelineEventInput,
): TimelineEvent {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new Error("Este contexto está arquivado e não permite criar eventos.");
  const title = input.title.trim();
  if (!title || title.length > 160) throw new Error("O título do evento deve conter entre 1 e 160 caracteres.");
  const store = readStore();
  const existing = store.timeline.filter((e) => matchesScope(e, resolved));
  const nextOrder = existing.reduce((max, e) => Math.max(max, e.event_order), -1) + 1;
  const now = new Date().toISOString();
  const created: TimelineEvent = {
    id: uuidV7(),
    profile_id: resolved.profile_id,
    book_id: resolved.book_id,
    universe_id: resolved.universe_id, series_id: resolved.series_id,
    origin_book_id: resolved.origin_book_id, origin_series_id: resolved.origin_series_id,
    title,
    era_label: input.era_label.trim(),
    description: input.description.trim(),
    event_order: nextOrder,
    chapter_id: input.chapter_id?.trim() || null,
    entity_ids_json: JSON.stringify(Array.from(new Set(input.entity_ids.filter(Boolean)))),
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  store.timeline.push(created);
  writeStore(store);
  return created;
}

export function browserUpdateTimelineEvent(
  scope: CodexScopeInput,
  eventId: string,
  input: UpdateTimelineEventInput,
): TimelineEvent {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new Error("Este contexto está arquivado e não permite editar eventos.");
  const title = input.title.trim();
  if (!title || title.length > 160) throw new Error("O título do evento deve conter entre 1 e 160 caracteres.");
  const store = readStore();
  const idx = store.timeline.findIndex((e) => e.id === eventId && matchesScope(e, resolved));
  if (idx === -1) throw new Error("Evento não encontrado.");
  const updated: TimelineEvent = {
    ...store.timeline[idx],
    title,
    era_label: input.era_label.trim(),
    description: input.description.trim(),
    chapter_id: input.chapter_id?.trim() || null,
    entity_ids_json: JSON.stringify(Array.from(new Set(input.entity_ids.filter(Boolean)))),
    updated_at: new Date().toISOString(),
  };
  store.timeline[idx] = updated;
  writeStore(store);
  return updated;
}

export function browserReorderTimelineEvents(
  scope: CodexScopeInput,
  orderedIds: string[],
): TimelineEvent[] {
  const resolved = browserResolveScope(scope);
  const store = readStore();
  if (resolved.is_archived) throw new Error("Este Códice está arquivado.");
  const current = store.timeline.filter(e => matchesScope(e, resolved));
  const ids = new Set(orderedIds);
  if (ids.size !== orderedIds.length || ids.size !== current.length || current.some(e => !ids.has(e.id))) {
    throw new Error("A lista de eventos mudou. Atualize antes de reordenar.");
  }
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  for (const event of store.timeline) {
    if (matchesScope(event, resolved) && orderMap.has(event.id)) {
      event.event_order = orderMap.get(event.id)!;
      event.updated_at = new Date().toISOString();
    }
  }
  writeStore(store);
  return browserListTimelineEvents(scope);
}

export function browserDeleteTimelineEvent(scope: CodexScopeInput, eventId: string): boolean {
  const resolved = browserResolveScope(scope);
  const store = readStore();
  const idx = store.timeline.findIndex((e) => e.id === eventId && matchesScope(e, resolved));
  if (resolved.is_archived) throw new Error("Este Códice está arquivado.");
  if (idx === -1) return false;
  store.timeline[idx].deleted_at = new Date().toISOString();
  writeStore(store);
  return true;
}
