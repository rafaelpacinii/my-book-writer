import {
  getCodexPanelPreferences, getCodexSheet, getLatestWritingResume,
  listCodexContexts, listCodexEntities, listCodexEntityTypes, listCodexTemplates,
  listContextualCodexEntities, resolveCodexContextTree, resolveCodexScope,
} from "@/lib/api/codex";
import { createResource } from "@/lib/data/resource";
import type { DataChange } from "@/lib/data/changes";
import type {
  BookWritingResumeStatus, CodexContext, CodexContextTree, CodexEntity, CodexEntityType,
  CodexKind, CodexPanelPreferences, CodexScope, CodexScopeInput, CodexSheet, CodexTemplate,
  ContextualCodexQueryInput, ContextualCodexResult,
} from "@/types/codex";

type Resource<T> = ReturnType<typeof createResource<T>>;
const entities = new Map<string, Resource<CodexEntity[]>>();
const entityTypes = new Map<string, Resource<CodexEntityType[]>>();
const sheets = new Map<string, Resource<CodexSheet | null>>();
const templates = new Map<string, Resource<CodexTemplate[]>>();
const contexts = new Map<string, Resource<CodexContext[]>>();
const scopes = new Map<string, Resource<CodexScope | null>>();
const contextTrees = new Map<string, Resource<CodexContextTree | null>>();
const contextualQueries = new Map<string, Resource<ContextualCodexResult | null>>();
const latestResumes = new Map<string, Resource<BookWritingResumeStatus | null>>();
const panelPrefs = new Map<string, Resource<CodexPanelPreferences | null>>();
export const emptyCodexScope = createResource<CodexScope | null>(async () => null);
export const emptyCodexEntities = createResource<CodexEntity[]>(async () => []);
export const emptyCodexEntityTypes = createResource<CodexEntityType[]>(async () => []);
export const emptyCodexSheet = createResource<CodexSheet | null>(async () => null);
export const emptyCodexTemplates = createResource<CodexTemplate[]>(async () => []);
export const emptyCodexContexts = createResource<CodexContext[]>(async () => []);
const key = (scope: CodexScopeInput) => [scope.profile_id, scope.book_id ?? null, scope.universe_id ?? null, scope.series_id ?? null];

function cached<T>(cache: Map<string, Resource<T>>, id: string, loader: () => Promise<T>): Resource<T> {
  const resource = cache.get(id) ?? createResource(loader);
  cache.delete(id);
  cache.set(id, resource);
  for (const [old, entry] of cache) {
    if (cache.size <= 64) break;
    if (old !== id && !entry.isObserved()) cache.delete(old);
  }
  return resource;
}
export const codexEntitiesResource = (scope: CodexScopeInput, kind?: CodexKind) =>
  cached(entities, JSON.stringify([...key(scope), kind ?? null]), () => listCodexEntities(scope, kind));
export const codexSheetResource = (scope: CodexScopeInput, id: string) =>
  cached(sheets, JSON.stringify([...key(scope), id]), () => getCodexSheet(scope, id));
export const codexTemplatesResource = (profileId: string, kind?: CodexKind) =>
  cached(templates, JSON.stringify([profileId, kind ?? null]), () => listCodexTemplates(profileId, kind));
export const codexEntityTypesResource = (profileId: string) =>
  cached(entityTypes, profileId, () => listCodexEntityTypes(profileId));
export const codexContextsResource = (profileId: string) => cached(contexts, profileId, () => listCodexContexts(profileId));
export const codexScopeResource = (scope: CodexScopeInput) =>
  cached(scopes, JSON.stringify(key(scope)), () => resolveCodexScope(scope));
export const codexContextTreeResource = (scope: CodexScopeInput, chapterId?: string | null) =>
  cached(contextTrees, JSON.stringify([...key(scope), chapterId ?? null]), () => resolveCodexContextTree(scope, chapterId));
export const contextualCodexResource = (input: ContextualCodexQueryInput) =>
  cached(contextualQueries, JSON.stringify([
    ...key(input.scope), input.coverage_kind ?? null, input.coverage_id ?? null,
    input.chapter_id ?? null, input.query ?? null, input.entity_type_id ?? null,
    input.kind ?? null, input.entity_ids ?? null, input.favorites_only ?? false, input.status ?? null,
    input.limit ?? null, input.offset ?? null,
  ]), () => listContextualCodexEntities(input));
export const latestWritingResumeResource = (profileId: string) =>
  cached(latestResumes, profileId, () => getLatestWritingResume(profileId));
export const codexPanelPreferencesResource = (profileId: string) =>
  cached(panelPrefs, profileId, () => getCodexPanelPreferences(profileId));

export function invalidateCodexResources(change: DataChange) {
  if (!["codex", "books", "series", "universes", "restore", "profile"].includes(change)) return;
  const clear = change !== "codex";
  for (const cache of [entities, entityTypes, sheets, templates, contexts, scopes, contextTrees, contextualQueries, latestResumes, panelPrefs]) {
    for (const resource of [...cache.values()]) resource.invalidate(clear);
  }
}
