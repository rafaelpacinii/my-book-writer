import { parseEntityTags } from "./codexDossier";
import type { CodexContext, CodexEntity, CodexEntityType, CodexFilterKind, CodexKind, CodexProjectKind, CodexScopeInput, CodexViewSection } from "@/types/codex";
import { resolveEntityType } from "@/lib/codex/types";

export const codexKinds = ["character", "location", "lore"] as const;
export const codexSections = ["entries", "overview", "templates"] as const;
export const CODEX_SECTION_LABELS: Record<CodexViewSection, string> = {
  overview: "Visão geral",
  entries: "Enciclopédia",
  timeline: "Linha do tempo",
  templates: "Personalização",
};

export function resolveCodexRouteSection(pathname: string, searchParams: URLSearchParams): CodexViewSection {
  if (pathname === "/codex/timeline") return "timeline";
  if (pathname === "/codex/sheet" || pathname === "/codex/editor") return "entries";
  const view = searchParams.get("view");
  return codexSections.find((item) => item === view) ?? "entries";
}

export function codexProjectFromParams(searchParams: URLSearchParams): { kind: CodexProjectKind; id: string } | null {
  const bookId = searchParams.get("bookId");
  const seriesId = searchParams.get("seriesId");
  const universeId = searchParams.get("universeId");
  const entries: Array<{ kind: CodexProjectKind; id: string }> = [];
  if (bookId) entries.push({ kind: "book", id: bookId });
  if (seriesId) entries.push({ kind: "series", id: seriesId });
  if (universeId) entries.push({ kind: "universe", id: universeId });
  return entries.length === 1 ? entries[0] : null;
}
export const codexLabels: Record<CodexKind, { singular: string; plural: string }> = {
  character: { singular: "Personagem", plural: "Personagens" },
  location: { singular: "Lugar", plural: "Lugares" },
  lore: { singular: "Conceito", plural: "Conceitos" },
};

export const normalizeCodexSearch = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");

export const contextKey = (context: Pick<CodexContext, "id" | "kind">) => `${context.kind}:${context.id}`;

export function codexSheetHref(scope: CodexScopeInput, entityId: string, kind?: CodexKind): string {
  const params = new URLSearchParams({ entityId });
  if (scope.book_id) params.set("bookId", scope.book_id);
  else if (scope.series_id) params.set("seriesId", scope.series_id);
  else params.set("universeId", scope.universe_id!);
  if (kind) params.set("kind", kind);
  return `/codex/sheet?${params}`;
}

export function codexEditorHref(scope: CodexScopeInput, entityId: string, fieldId: string): string {
  const params = new URLSearchParams({ entityId, fieldId });
  if (scope.book_id) params.set("bookId", scope.book_id);
  else if (scope.series_id) params.set("seriesId", scope.series_id);
  else params.set("universeId", scope.universe_id!);
  return `/codex/editor?${params}`;
}

export function codexTimelineHref(scope: Pick<CodexScopeInput, "book_id" | "universe_id" | "series_id">): string {
  const params = new URLSearchParams();
  if (scope.book_id) params.set("bookId", scope.book_id);
  else if (scope.series_id) params.set("seriesId", scope.series_id);
  else if (scope.universe_id) params.set("universeId", scope.universe_id);
  return `/codex/timeline?${params}`;
}

export function codexNewSheetHref(
  scope: Pick<CodexScopeInput, "book_id" | "universe_id" | "series_id">,
  options?: { kind?: CodexFilterKind; templateId?: string; draftId?: string },
): string {
  const params = new URLSearchParams();
  if (scope.book_id) params.set("bookId", scope.book_id);
  else if (scope.series_id) params.set("seriesId", scope.series_id);
  else if (scope.universe_id) params.set("universeId", scope.universe_id);
  if (options?.kind && options.kind !== "all") params.set("kind", options.kind);
  if (options?.templateId) params.set("templateId", options.templateId);
  if (options?.draftId) params.set("draftId", options.draftId);
  return `/codex/new?${params}`;
}

export function contextScope(profile: string, context: Pick<CodexContext, "id" | "kind">): CodexScopeInput {
  return context.kind === "book" ? { profile_id: profile, book_id: context.id }
    : context.kind === "series" ? { profile_id: profile, series_id: context.id }
    : { profile_id: profile, universe_id: context.id };
}

export function codexHref(
  context: Pick<CodexContext, "id" | "kind">,
  kind: CodexFilterKind,
  view: CodexViewSection = "entries",
): string {
  const params = new URLSearchParams({ [context.kind + "Id"]: context.id });
  if (view !== "entries") params.set("view", view);
  if (view === "entries" && kind !== "all") params.set("kind", kind);
  else if (view === "entries") params.set("kind", "all");
  return `/codex?${params}`;
}

export interface CodexFilterOptions {
  favoritesOnly?: boolean;
  statusFilter?: string;
  tag?: string;
  types?: CodexEntityType[];
}

export function filterCodex(
  entities: CodexEntity[],
  kind: CodexFilterKind,
  query: string,
  options: CodexFilterOptions = {},
): CodexEntity[] {
  const needle = normalizeCodexSearch(query.trim());
  const types = options.types ?? [];
  const statusNeedle = options.statusFilter?.trim() || "";
  return entities.filter((entity) => {
    const resolved = resolveEntityType(entity, types);
    const matchesKind = kind === "all"
      || entity.kind === kind
      || entity.entity_type_id === kind
      || resolved?.slug === kind
      || resolved?.id === kind;
    if (!matchesKind) return false;
    if (options.favoritesOnly && !entity.is_favorite) return false;
    if (statusNeedle && (entity.status ?? "").trim() !== statusNeedle) return false;
    if (options.tag && !parseEntityTags(entity.tags_json).includes(options.tag)) return false;
    if (!needle) return true;
    const haystack = normalizeCodexSearch([
      entity.name, entity.summary, entity.role, entity.status, entity.archetype, entity.tags_json,
      resolved?.name, resolved?.plural_name,
    ].filter(Boolean).join(" "));
    return haystack.includes(needle);
  }).sort((a, b) => a.name.localeCompare(b.name, "pt-BR") || a.id.localeCompare(b.id));
}

export function formatCodexFilterSummary(args: {
  query: string;
  typeFilter: string;
  favoritesOnly: boolean;
  statusFilter: string;
  tag?: string;
  types: CodexEntityType[];
}): string {
  const parts: string[] = [];
  if (args.query.trim()) parts.push(`“${args.query.trim()}”`);
  if (args.typeFilter !== "all") {
    const found = args.types.find((t) => t.id === args.typeFilter || t.slug === args.typeFilter);
    parts.push(found?.plural_name ?? args.typeFilter);
  }
  if (args.favoritesOnly) parts.push("Favoritos");
  if (args.statusFilter.trim()) parts.push(`Status: ${args.statusFilter.trim()}`);
  if (args.tag?.trim()) parts.push(`Tag: ${args.tag.trim()}`);
  return parts.join(" · ");
}

export function codexFilterClearLabel(args: {
  query: string;
  typeFilter: string;
  favoritesOnly: boolean;
  statusFilter: string;
  tag?: string;
}): string {
  const onlyQuery = Boolean(args.query.trim())
    && args.typeFilter === "all" && !args.favoritesOnly && !args.statusFilter.trim() && !args.tag?.trim();
  return onlyQuery ? "Limpar busca" : "Limpar filtros";
}

export function matchesEntityTypeFilter(
  entity: CodexEntity,
  filterKind: CodexFilterKind,
  types: CodexEntityType[],
): boolean {
  if (filterKind === "all") return true;
  if (entity.kind === filterKind || entity.entity_type_id === filterKind) return true;
  const resolved = resolveEntityType(entity, types);
  return resolved?.slug === filterKind || resolved?.id === filterKind;
}
