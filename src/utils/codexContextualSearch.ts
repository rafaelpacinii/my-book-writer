import { normalizeCodexSearch } from "@/utils/codexHub";
import type { ContextualCodexEntity, CodexEntity } from "@/types/codex";

export interface LocalRankOptions {
  query?: string;
  entityTypeId?: string | null;
  favoritesOnly?: boolean;
  status?: string | null;
}

function matchNameScore(item: ContextualCodexEntity, needle: string): number | null {
  const name = normalizeCodexSearch(item.entity.name);
  if (name === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.includes(needle)) return 2;
  const haystack = normalizeCodexSearch([
    item.entity.role,
    item.entity.summary,
    item.entity.status,
    item.entity.archetype,
    item.entity.tags_json,
    item.entity_type_name,
    item.searchable_fields_preview,
  ].filter(Boolean).join(" "));
  return haystack.includes(needle) ? 3 : null;
}

const TIER_ORDER: Record<ContextualCodexEntity["match_tier"], number> = {
  chapter: 0,
  coverage: 1,
  rest_of_owner: 2,
};

export function rankContextualCodexEntities(
  items: ContextualCodexEntity[],
  options: LocalRankOptions = {},
): ContextualCodexEntity[] {
  const needle = normalizeCodexSearch((options.query ?? "").trim());
  const statusNeedle = (options.status ?? "").trim();
  const typeFilter = (options.entityTypeId ?? "").trim();
  const seen = new Set<string>();
  const ranked: Array<{ tier: number; score: number; name: string; item: ContextualCodexEntity }> = [];

  for (const item of items) {
    if (seen.has(item.entity.id)) continue;
    seen.add(item.entity.id);
    if (typeFilter && item.entity.entity_type_id !== typeFilter && item.entity.kind !== typeFilter) {
      continue;
    }
    if (options.favoritesOnly && !item.entity.is_favorite) continue;
    if (statusNeedle && (item.entity.status ?? "").trim() !== statusNeedle) continue;
    const score = needle ? matchNameScore(item, needle) : 0;
    if (score === null) continue;
    ranked.push({
      tier: TIER_ORDER[item.match_tier],
      score,
      name: normalizeCodexSearch(item.entity.name),
      item,
    });
  }

  ranked.sort((a, b) =>
    a.tier - b.tier
    || a.score - b.score
    || a.name.localeCompare(b.name, "pt-BR")
    || a.item.entity.id.localeCompare(b.item.entity.id));
  return ranked.map((entry) => entry.item);
}

export interface InitialCodexGroups {
  inChapter: ContextualCodexEntity[];
  inCoverage: ContextualCodexEntity[];
  favorites: ContextualCodexEntity[];
  recent: ContextualCodexEntity[];
}

export function groupInitialContextualCodex(
  items: ContextualCodexEntity[],
  limits = { inChapter: 12, inCoverage: 12, favorites: 8, recent: 6 },
): InitialCodexGroups {
  const used = new Set<string>();
  const take = (list: ContextualCodexEntity[], max: number) => {
    const out: ContextualCodexEntity[] = [];
    for (const item of list) {
      if (out.length >= max) break;
      if (used.has(item.entity.id)) continue;
      used.add(item.entity.id);
      out.push(item);
    }
    return out;
  };

  const inChapter = take(items.filter((i) => i.in_active_chapter), limits.inChapter);
  const inCoverage = take(items.filter((i) => i.in_coverage), limits.inCoverage);
  const favorites = take(items.filter((i) => Boolean(i.entity.is_favorite)), limits.favorites);
  const recentCandidates = items
    .filter((i) => Boolean(i.last_viewed_at))
    .sort((a, b) => (b.last_viewed_at ?? "").localeCompare(a.last_viewed_at ?? "") || a.entity.id.localeCompare(b.entity.id));
  const recent = take(recentCandidates, limits.recent);
  return { inChapter, inCoverage, favorites, recent };
}

export function takeUniqueCodexEntities<T extends { entity: { id: string } }>(
  list: T[],
  used: Set<string>,
  max: number,
): T[] {
  const out: T[] = [];
  for (const item of list) {
    if (out.length >= max) break;
    if (used.has(item.entity.id)) continue;
    used.add(item.entity.id);
    out.push(item);
  }
  return out;
}

export function findCodexHomonyms<T extends Pick<CodexEntity, "id" | "name">>(
  entities: T[],
  name: string,
): T[] {
  const needle = normalizeCodexSearch(name.trim());
  if (needle.length < 2) return [];
  return entities.filter((entity) => normalizeCodexSearch(entity.name.trim()) === needle);
}
