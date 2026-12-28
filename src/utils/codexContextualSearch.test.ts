import { describe, expect, it } from "vitest";
import type { ContextualCodexEntity } from "@/types/codex";
import {
  findCodexHomonyms,
  groupInitialContextualCodex,
  rankContextualCodexEntities,
} from "./codexContextualSearch";

function makeItem(
  id: string,
  name: string,
  overrides: Partial<ContextualCodexEntity> = {},
  entityOverrides: Partial<ContextualCodexEntity["entity"]> = {},
): ContextualCodexEntity {
  return {
    entity: {
      id,
      profile_id: "p1",
      book_id: null,
      universe_id: "u1",
      kind: "character",
      name,
      summary: null,
      role: null,
      status: null,
      archetype: null,
      tags_json: "[]",
      position: 0,
      is_favorite: false,
      created_at: "2026-12-27T00:00:00Z",
      updated_at: "2026-12-27T00:00:00Z",
      deleted_at: null,
      ...entityOverrides,
    },
    entity_type_name: "Personagem",
    entity_type_icon: "user-round",
    match_tier: "rest_of_owner",
    in_active_chapter: false,
    in_coverage: false,
    explicit_book_ids: [],
    explicit_series_ids: [],
    narrative_book_ids: [],
    context_labels: [],
    last_viewed_at: null,
    searchable_fields_preview: "",
    ...overrides,
  };
}

describe("codexContextualSearch", () => {
  it("normalizes accents/case, deduplicates by id, and ranks chapter -> coverage -> rest", () => {
    const items = [
      makeItem("e-other-exact", "Arthur", { match_tier: "rest_of_owner" }),
      makeItem("e-cov-prefix", "Arthur de Lorian", { match_tier: "coverage", in_coverage: true }),
      makeItem("e-ch-summary", "Comandante", { match_tier: "chapter", in_active_chapter: true, in_coverage: true }, { summary: "Mentor de Árthur" }),
      makeItem("e-cov-exact", "Árthur", { match_tier: "coverage", in_coverage: true }),
      makeItem("e-cov-exact", "Árthur duplicado", { match_tier: "coverage", in_coverage: true }),
    ];
    const ranked = rankContextualCodexEntities(items, { query: "arthur" });
    expect(ranked.map((r) => r.entity.id)).toEqual([
      "e-ch-summary",
      "e-cov-exact",
      "e-cov-prefix",
      "e-other-exact",
    ]);
  });

  it("groups initial consultation without repeating the same entity", () => {
    const items = [
      makeItem("a", "Arthur", { match_tier: "chapter", in_active_chapter: true, in_coverage: true, last_viewed_at: "2026-12-27T12:00:00Z" }, { is_favorite: true }),
      makeItem("b", "Helena", { match_tier: "coverage", in_coverage: true, last_viewed_at: "2026-12-27T11:00:00Z" }, { is_favorite: true }),
      makeItem("c", "Marcus", { match_tier: "rest_of_owner", last_viewed_at: "2026-12-27T10:00:00Z" }, { is_favorite: true }),
      makeItem("d", "Fortaleza", { match_tier: "rest_of_owner", last_viewed_at: "2026-12-27T13:00:00Z" }),
    ];
    const groups = groupInitialContextualCodex(items);
    expect(groups.inChapter.map((i) => i.entity.id)).toEqual(["a"]);
    expect(groups.inCoverage.map((i) => i.entity.id)).toEqual(["b"]);
    expect(groups.favorites.map((i) => i.entity.id)).toEqual(["c"]);
    expect(groups.recent.map((i) => i.entity.id)).toEqual(["d"]);
  });

  it("detects homonyms ignoring accents and case", () => {
    const entities = [
      { id: "1", name: "Árthur Valen" },
      { id: "2", name: "Helena" },
    ];
    expect(findCodexHomonyms(entities, "arthur valen").map((e) => e.id)).toEqual(["1"]);
    expect(findCodexHomonyms(entities, "a")).toEqual([]);
  });

  it("ranks 1,000 synthetic entities comfortably under the 200ms target", () => {
    const items: ContextualCodexEntity[] = Array.from({ length: 1000 }, (_, i) =>
      makeItem(`e-${i}`, i % 25 === 0 ? `Arthur ${i}` : `Entidade ${i}`, {
        match_tier: i < 15 ? "chapter" : i < 180 ? "coverage" : "rest_of_owner",
        in_active_chapter: i < 15,
        in_coverage: i < 180,
        searchable_fields_preview: i % 10 === 0 ? "Fortaleza de pedra negra" : "",
      }),
    );
    const start = performance.now();
    const res = rankContextualCodexEntities(items, { query: "arthur" });
    const elapsed = performance.now() - start;
    expect(res.length).toBe(40);
    expect(elapsed).toBeLessThan(200);
  });
});
