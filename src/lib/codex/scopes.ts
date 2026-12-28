import type { Book } from "@/types/book";
import type { BookSeries } from "@/types/series";
import type { Universe } from "@/types/universe";
import type { CodexContext, CodexScope, CodexScopeInput } from "@/types/codex";
import type { CodexStore, StoredContext } from "@/lib/codex/storage";
import { localRows } from "@/lib/codex/storage";
import { CodexError, invalid, missing } from "@/lib/codex/errors";

export function assertProfile(id: string) {
  let profile: unknown;
  try { profile = JSON.parse(localStorage.getItem("my_book_writer_profile") ?? '{"id":"local-default-id"}'); }
  catch { throw new CodexError("storage", "Não foi possível ler o perfil local."); }
  if (!profile || typeof profile !== "object" || !("id" in profile) || profile.id !== id) missing("Perfil não encontrado");
}
function parents() {
  return { books: localRows<Book>("my_book_writer_books"), series: localRows<BookSeries>("my_book_writer_series"),
    universes: localRows<Universe>("my_book_writer_universes") };
}
type Owner = { profile_id: string; book_id: string | null; series_id?: string | null; universe_id: string | null };
export const TIMELINE_STORAGE_KEY = "my_book_writer_worldbuilding_v1";
function project(input: Owner, data: ReturnType<typeof parents>) {
  const profile = input.profile_id;
  const book = data.books.find(b => b.id === input.book_id && b.profile_id === profile);
  const series = data.series.find(s => s.id === (input.series_id ?? book?.series_id) && s.profile_id === profile);
  const direct = data.universes.find(u => u.id === (input.universe_id ?? book?.universe_id) && u.profile_id === profile);
  const parent = input.book_id ? book : input.series_id ? series : direct;
  const activeSeries = series && !series.deleted_at ? series : null;
  const universe = direct && !direct.deleted_at ? direct : data.universes.find(u =>
    u.id === activeSeries?.universe_id && !u.deleted_at && u.profile_id === profile);
  return { parent, universe, series: activeSeries };
}

function remember(store: CodexStore, context: StoredContext) {
  const i = store.contexts.findIndex(c => c.id === context.id && c.kind === context.kind && c.profile_id === context.profile_id);
  if (i < 0) store.contexts.push(context);
  else store.contexts[i] = context;
}

function worldData(): { timeline?: import("@/types/worldbuilding").TimelineEvent[] } {
  const raw = localStorage.getItem(TIMELINE_STORAGE_KEY);
  return raw ? JSON.parse(raw) : {};
}
export function normalizeScopes(store: CodexStore) {
  const data = parents();
  const world = worldData();
  const events = world.timeline ?? [];
  const volume = (id: string | null) => data.books.find(b => b.id === id)?.series_volume ?? 0;
  const sorted = [...events].sort((a,b) => volume(a.book_id) - volume(b.book_id)
    || a.event_order - b.event_order || a.id.localeCompare(b.id));
  let moved = false;
  for (const row of [...store.entities, ...sorted]) {
    if (row.universe_id) continue;
    const { parent, universe, series } = project(row, data);
    if (!parent || parent.deleted_at || (!universe && (!series || row.series_id))) continue;
    row.origin_book_id ??= row.book_id;
    row.origin_series_id ??= series?.id ?? null;
    row.book_id = null;
    row.series_id = universe ? null : series!.id;
    row.universe_id = universe?.id ?? null;
    if ("event_order" in row) {
      row.event_order = events.reduce((max, e) => e !== row && !e.deleted_at && e.profile_id === row.profile_id
        && e.universe_id === row.universe_id && (e.series_id ?? null) === row.series_id
        ? Math.max(max, e.event_order) : max, -1) + 1;
      moved = true;
    }
    const owner = universe ?? series!;
    remember(store, { id: owner.id, name: owner.name, profile_id: owner.profile_id, kind: universe ? "universe" : "series" });
  }
  if (moved) localStorage.setItem(TIMELINE_STORAGE_KEY, JSON.stringify(world));
}

export function resolveScope(store: CodexStore, input: CodexScopeInput): CodexScope {
  assertProfile(input.profile_id);
  const ids = [input.book_id, input.series_id, input.universe_id].filter(id => id != null);
  if (ids.length !== 1 || !ids[0].trim()) invalid("Informe um livro, série ou universo.");
  const base = { profile_id: input.profile_id, book_id: input.book_id ?? null,
    series_id: input.series_id ?? null, universe_id: input.universe_id ?? null };
  const kind = input.book_id ? "book" : input.series_id ? "series" : "universe";
  const { parent, series, universe } = project(base, parents());
  if (parent) remember(store, { id: parent.id, name: "title" in parent ? parent.title : parent.name, kind, profile_id: input.profile_id });
  else if (!store.contexts.some(c => c.id === ids[0] && c.kind === kind && c.profile_id === input.profile_id)) {
    missing("Projeto não encontrado neste perfil");
  }
  if (!parent || parent.deleted_at) return { ...base, is_archived: true };
  return { ...base, is_archived: false, origin_book_id: base.book_id, origin_series_id: series?.id ?? null,
    book_id: series || universe ? null : base.book_id, series_id: universe ? null : series?.id ?? null,
    universe_id: universe?.id ?? null };
}
export function listContexts(store: CodexStore, profile: string): CodexContext[] {
  assertProfile(profile);
  const data = parents();
  const entries: StoredContext[] = [
    ...data.universes.map(item => ({ ...item, kind: "universe" as const })),
    ...data.series.map(item => ({ ...item, kind: "series" as const })),
    ...data.books.map(item => ({ ...item, name: item.title, kind: "book" as const })),
    ...store.contexts,
  ];
  const rows = [...store.entities, ...worldData().timeline ?? []];
  const result: CodexContext[] = [];
  for (const {id,kind,name,profile_id} of entries) {
    if (profile_id !== profile || result.some(c => c.id === id && c.kind === kind)) continue;
    const input = kind === "book" ? { profile_id, book_id: id } : kind === "series" ? { profile_id, series_id: id } : { profile_id, universe_id: id };
    const scope = resolveScope(store, input);
    const field = kind === "book" ? "book_id" : kind === "series" ? "series_id" : "universe_id";
    if (scope[field] !== id || (scope.is_archived && !rows.some(e => e.profile_id === profile && !e.deleted_at && e[field] === id))) continue;
    result.push({ id, name, kind, is_archived: scope.is_archived });
  }
  return result.sort((a,b) => Number(a.is_archived) - Number(b.is_archived) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
