import type {
  CodexCategoryInput, CodexKind, CodexScopeInput,
  CreateCodexEntityInput, CreateCodexEntityTypeInput,
  DeleteCodexEntityTypeInput, UpdateCodexEntityInput, UpdateCodexEntityTypeInput,
} from "@/types/codex";
import { readCodexStore, writeCodexStore, type CodexStore } from "@/lib/codex/storage";
import { TIMELINE_STORAGE_KEY, assertProfile, listContexts, normalizeScopes, resolveScope } from "@/lib/codex/scopes";
import { ensurePresets } from "@/lib/codex/presets";
import { ensureSystemEntityTypes, makeTypeSlug } from "@/lib/codex/types";
import { findEntity, replaceStructure, sheet, templateStructure } from "@/lib/codex/structure";
import { codexKinds, label, optionalText, tags, writable } from "@/lib/codex/validation";
import { invalid, missing } from "@/lib/codex/errors";
import { uuidV7 } from "@/utils/uuidV7";

export function transaction<T>(action: (store: CodexStore) => T): T {
  const store = readCodexStore();
  const before = JSON.stringify(store);
  const timeline = localStorage.getItem(TIMELINE_STORAGE_KEY);
  try {
    normalizeScopes(store);
    const result = structuredClone(action(store));
    if (JSON.stringify(store) !== before) writeCodexStore(store);
    return result;
  } catch (error) {
    if (timeline !== null && localStorage.getItem(TIMELINE_STORAGE_KEY) !== timeline) {
      localStorage.setItem(TIMELINE_STORAGE_KEY, timeline);
    }
    throw error;
  }
}
export const browserResolveScope = (scope: CodexScopeInput) => transaction((store) => resolveScope(store, scope));
export const browserListContexts = (profile: string) => transaction((store) => listContexts(store, profile));
export const browserGetSheet = (scope: CodexScopeInput, id: string) => transaction((store) => sheet(store, resolveScope(store, scope), id));
export const browserListEntities = (input: CodexScopeInput, kind?: CodexKind) => transaction((store) => {
  const scope = resolveScope(store, input);
  return store.entities.filter((item) => item.profile_id === scope.profile_id && item.book_id === scope.book_id
    && item.universe_id === scope.universe_id && (item.series_id ?? null) === (scope.series_id ?? null) && !item.deleted_at && (!kind || item.kind === kind))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
});
export const browserListEntityTypes = (profileId: string) => transaction((store) => {
  assertProfile(profileId);
  ensureSystemEntityTypes(store, profileId);
  return store.entityTypes.filter((item) => item.profile_id === profileId && !item.deleted_at)
    .map(t => ({ ...t, usage_count: store.entities.filter(e => e.profile_id === profileId && !e.deleted_at && e.entity_type_id === t.id).length }))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
});
export const browserCreateEntityType = (input: CreateCodexEntityTypeInput) => transaction((store) => {
  assertProfile(input.profile_id);
  ensureSystemEntityTypes(store, input.profile_id);
  const name = input.name.trim();
  const plural = input.plural_name.trim();
  if (!name || name.length > 80) invalid("O nome do tipo deve ter entre 1 e 80 caracteres");
  if (!plural || plural.length > 80) invalid("O nome plural deve ter entre 1 e 80 caracteres");
  if (!codexKinds.includes(input.family)) invalid("Família de tipo inválida");
  const baseSlug = makeTypeSlug(name);
  const exists = store.entityTypes.some((item) => item.profile_id === input.profile_id && item.slug === baseSlug && !item.deleted_at);
  const slug = exists ? `${baseSlug}_${uuidV7().slice(-6)}` : baseSlug;
  const now = new Date().toISOString();
  const position = Math.max(-1, ...store.entityTypes.filter((i) => i.profile_id === input.profile_id && !i.deleted_at).map((i) => i.position)) + 1;
  const created = {
    id: uuidV7(), profile_id: input.profile_id, slug, name, plural_name: plural,
    family: input.family, icon: input.icon?.trim() || "sparkles",
    can_be_pov: Boolean(input.can_be_pov), can_be_location: Boolean(input.can_be_location),
    default_template_id: input.default_template_id ?? null, is_system: false, position,
    created_at: now, updated_at: now, deleted_at: null,
  };
  store.entityTypes.push(created);
  return created;
});
export const browserUpdateEntityType = (profileId: string, id: string, input: UpdateCodexEntityTypeInput) => transaction((store) => {
  const item = store.entityTypes.find((t) => t.id === id && t.profile_id === profileId && !t.deleted_at);
  if (!item) missing("Tipo de ficha não encontrado");
  if (item.is_system) invalid("Tipos iniciais do sistema não podem ser alterados");
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed || trimmed.length > 80) invalid("O nome do tipo deve ter entre 1 e 80 caracteres");
    item.name = trimmed;
  }
  if (input.plural_name !== undefined) {
    const trimmed = input.plural_name.trim();
    if (!trimmed || trimmed.length > 80) invalid("O nome plural deve ter entre 1 e 80 caracteres");
    item.plural_name = trimmed;
  }
  if (input.icon !== undefined && input.icon.trim()) item.icon = input.icon.trim();
  if (input.can_be_pov !== undefined) item.can_be_pov = input.can_be_pov;
  if (input.can_be_location !== undefined) item.can_be_location = input.can_be_location;
  if (input.default_template_id !== undefined) item.default_template_id = input.default_template_id || null;
  item.updated_at = new Date().toISOString();
  return item;
});
export const browserDeleteEntityType = (input: DeleteCodexEntityTypeInput) => transaction((store) => {
  const item = store.entityTypes.find((t) => t.id === input.id && t.profile_id === input.profile_id && !t.deleted_at);
  if (!item) missing("Tipo de ficha não encontrado");
  if (item.is_system) invalid("Tipos iniciais do sistema não podem ser removidos");
  const affected = store.entities.filter((e) => e.profile_id === input.profile_id && e.entity_type_id === item.id && !e.deleted_at);
  if (affected.length > 0) {
    if (!input.remap_to_type_id) invalid("Este tipo possui fichas vinculadas. Escolha outro tipo para remapeá-las antes de excluir.");
    if (input.remap_to_type_id === item.id) invalid("Escolha um tipo de destino diferente");
    const target = store.entityTypes.find((t) => t.id === input.remap_to_type_id && t.profile_id === input.profile_id && !t.deleted_at);
    if (!target) missing("Tipo de destino não encontrado");
    const now = new Date().toISOString();
    for (const entity of affected) {
      entity.entity_type_id = target.id;
      entity.kind = target.family;
      entity.updated_at = now;
    }
  }
  item.deleted_at = item.updated_at = new Date().toISOString();
});
export const browserToggleEntityFavorite = (input: CodexScopeInput, id: string, isFavorite: boolean) => transaction((store) => {
  const scope = resolveScope(store, input);
  writable(scope);
  const entity = findEntity(store, scope, id);
  entity.is_favorite = isFavorite;
  entity.updated_at = new Date().toISOString();
  return entity;
});
export const browserCreateEntity = (input: CreateCodexEntityInput) => transaction((store) => {
  const scope = resolveScope(store, input.scope);
  writable(scope);
  const name = label(input.name);
  ensurePresets(store, scope.profile_id);
  ensureSystemEntityTypes(store, scope.profile_id);
  const resolvedType = input.entity_type_id
    ? store.entityTypes.find((t) => t.id === input.entity_type_id && t.profile_id === scope.profile_id && !t.deleted_at)
    : store.entityTypes.find((t) => t.slug === input.kind && t.profile_id === scope.profile_id && !t.deleted_at);
  if (!resolvedType) missing("Tipo de ficha não encontrado neste perfil");
  const family = resolvedType.family;
  if (!codexKinds.includes(family)) invalid("Tipo de ficha inválido");
  const template = store.templates.find((item) => item.profile_id === scope.profile_id && !item.deleted_at
    && (input.template_id ? item.id === input.template_id
      : resolvedType.default_template_id ? item.id === resolvedType.default_template_id
        : item.kind === family && Boolean(item.preset_key)));
  if (!template) missing("Modelo não encontrado neste perfil");
  if (template.kind !== family) invalid("O modelo não corresponde ao tipo da ficha");
  const now = new Date().toISOString();
  const id = uuidV7();
  const position = Math.max(-1, ...store.entities.filter((item) => item.profile_id === scope.profile_id && item.book_id === scope.book_id
    && item.universe_id === scope.universe_id && (item.series_id ?? null) === (scope.series_id ?? null) && !item.deleted_at).map((item) => item.position)) + 1;
  store.entities.push({ id, profile_id: scope.profile_id, book_id: scope.book_id, universe_id: scope.universe_id,
    series_id: scope.series_id, origin_book_id: scope.origin_book_id, origin_series_id: scope.origin_series_id,
    kind: family, entity_type_id: resolvedType.id, is_favorite: false, name, position,
    summary: null, role: null, status: null, archetype: null, tags_json: "[]",
    created_at: now, updated_at: now, deleted_at: null });
  replaceStructure(store, scope, id, JSON.parse(template.schema_json) as CodexCategoryInput[]);
  return sheet(store, scope, id);
});
export const browserUpdateEntity = (input: CodexScopeInput, id: string, changes: UpdateCodexEntityInput) => transaction((store) => {
  const scope = resolveScope(store, input);
  writable(scope);
  const entity = findEntity(store, scope, id);
  if (changes.name !== undefined) entity.name = label(changes.name);
  for (const key of ["summary", "role", "status", "archetype"] as const) {
    const value = changes[key];
    if (value !== undefined) entity[key] = optionalText(value);
  }
  if (changes.tags !== undefined) entity.tags_json = JSON.stringify(tags(changes.tags));
  if (changes.entity_type_id !== undefined && changes.entity_type_id) {
    const nextType = store.entityTypes.find((t) => t.id === changes.entity_type_id && t.profile_id === scope.profile_id && !t.deleted_at);
    if (!nextType) missing("Tipo de ficha não encontrado");
    entity.entity_type_id = nextType.id;
    entity.kind = nextType.family;
  }
  if (changes.is_favorite !== undefined) entity.is_favorite = changes.is_favorite;
  entity.updated_at = new Date().toISOString();
  return entity;
});
export const browserDeleteEntity = (input: CodexScopeInput, id: string) => transaction((store) => {
  const scope = resolveScope(store, input);
  writable(scope);
  const entity = findEntity(store, scope, id);
  entity.deleted_at = entity.updated_at = new Date().toISOString();
});
export const browserSaveStructure = (input: CodexScopeInput, id: string, categories: CodexCategoryInput[]) => transaction((store) => {
  const scope = resolveScope(store, input);
  writable(scope);
  findEntity(store, scope, id);
  replaceStructure(store, scope, id, categories);
  return sheet(store, scope, id);
});
export const browserListTemplates = (profile: string, kind?: CodexKind) => transaction((store) => {
  ensurePresets(store, profile);
  return store.templates.filter((item) => item.profile_id === profile && !item.deleted_at && (!kind || item.kind === kind))
    .sort((a, b) => Number(!a.preset_key) - Number(!b.preset_key) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
});
export const browserSaveTemplate = (input: CodexScopeInput, entityId: string, name: string) => transaction((store) => {
  const source = sheet(store, resolveScope(store, input), entityId);
  const now = new Date().toISOString();
  const template = { id: uuidV7(), profile_id: input.profile_id, name: label(name), kind: source.entity.kind,
    preset_key: null, schema_json: JSON.stringify(templateStructure(source)), created_at: now, updated_at: now, deleted_at: null };
  store.templates.push(template);
  return template;
});
export const browserDeleteTemplate = (profile: string, id: string) => transaction((store) => {
  assertProfile(profile);
  const template = store.templates.find((item) => item.id === id && item.profile_id === profile && !item.deleted_at);
  if (!template) missing("Modelo não encontrado neste perfil");
  if (template.preset_key) invalid("Os modelos iniciais são preservados; salve uma cópia personalizada");
  if (store.entityTypes.some(t => t.profile_id === profile && !t.deleted_at && t.default_template_id === id)) {
    invalid("Escolha outro modelo padrão nos tipos vinculados antes de remover este modelo.");
  }
  template.deleted_at = template.updated_at = new Date().toISOString();
});
