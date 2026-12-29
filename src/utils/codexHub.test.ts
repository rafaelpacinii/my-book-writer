import { describe, expect, it } from "vitest";
import {
  CODEX_SECTION_LABELS,
  codexFilterClearLabel,
  codexHref,
  codexProjectFromParams,
  filterCodex,
  formatCodexFilterSummary,
  resolveCodexRouteSection,
} from "@/utils/codexHub";
import type { CodexEntity, CodexEntityType } from "@/types/codex";

const baseType = (id: string, slug: string, name: string, family: "character" | "location" | "lore"): CodexEntityType => ({
  id, profile_id: "p1", slug, name, plural_name: `${name}s`, family, icon: "sparkles",
  can_be_pov: family === "character", can_be_location: family === "location",
  default_template_id: null, is_system: slug === family, position: 0,
  created_at: "2026-01-01", updated_at: "2026-01-01", deleted_at: null,
});

const baseEntity = (id: string, name: string, kind: "character" | "location" | "lore", extra: Partial<CodexEntity> = {}): CodexEntity => ({
  id, profile_id: "p1", book_id: null, universe_id: "w1", kind, name,
  summary: null, role: null, status: null, archetype: null, tags_json: "[]",
  position: 0, created_at: "2026-01-01", updated_at: "2026-01-01", deleted_at: null,
  ...extra,
});

describe("codexHub C03 filtering and URLs", () => {
  const types = [
    baseType("t-char", "character", "Personagem", "character"),
    baseType("t-loc", "location", "Lugar", "location"),
    baseType("t-fac", "faccao", "Facção", "lore"),
  ];
  const entities = [
    baseEntity("e1", "Amélia", "character", { entity_type_id: "t-char", status: "Ativa", is_favorite: true }),
    baseEntity("e2", "Aurora", "location", { entity_type_id: "t-loc", status: "Em ruínas" }),
    baseEntity("e3", "Ordem do Farol", "lore", { entity_type_id: "t-fac", is_favorite: true }),
  ];

  it("aggregates all entity types under 'all' and normalizes accents on search", () => {
    expect(filterCodex(entities, "all", "", { types }).map((e) => e.id)).toEqual(["e1", "e2", "e3"]);
    expect(filterCodex(entities, "all", "amelia", { types }).map((e) => e.id)).toEqual(["e1"]);
    expect(filterCodex(entities, "all", "faccao", { types }).map((e) => e.id)).toEqual(["e3"]);
  });

  it("filters by legacy family, custom type id, favorites and status", () => {
    expect(filterCodex(entities, "t-fac", "", { types }).map((e) => e.id)).toEqual(["e3"]);
    expect(filterCodex(entities, "lore", "", { types }).map((e) => e.id)).toEqual(["e3"]);
    expect(filterCodex(entities, "all", "", { types, favoritesOnly: true }).map((e) => e.id)).toEqual(["e1", "e3"]);
    expect(filterCodex(entities, "all", "", { types, statusFilter: "Ativa" }).map((e) => e.id)).toEqual(["e1"]);
  });

  it("builds compatible codex URLs for views and filters", () => {
    expect(codexHref({ id: "w1", kind: "universe" }, "all")).toBe("/codex?universeId=w1&kind=all");
    expect(codexHref({ id: "w1", kind: "universe" }, "character")).toBe("/codex?universeId=w1&kind=character");
    expect(codexHref({ id: "w1", kind: "universe" }, "all", "overview")).toBe("/codex?universeId=w1&view=overview");
    expect(codexHref({ id: "w1", kind: "universe" }, "all", "templates")).toBe("/codex?universeId=w1&view=templates");
  });

  it("derives unified section and requested project from route and params (Lote A)", () => {
    expect(resolveCodexRouteSection("/codex", new URLSearchParams("bookId=v2&view=overview"))).toBe("overview");
    expect(resolveCodexRouteSection("/codex", new URLSearchParams("bookId=v2&view=entries"))).toBe("entries");
    expect(resolveCodexRouteSection("/codex", new URLSearchParams("bookId=v2&kind=location"))).toBe("entries");
    expect(resolveCodexRouteSection("/codex", new URLSearchParams("universeId=world"))).toBe("entries");
    expect(resolveCodexRouteSection("/codex", new URLSearchParams("bookId=v2&view=templates"))).toBe("templates");
    expect(resolveCodexRouteSection("/codex/timeline", new URLSearchParams("bookId=v2"))).toBe("timeline");
    expect(resolveCodexRouteSection("/codex/sheet", new URLSearchParams("bookId=v2&entityId=e1"))).toBe("entries");
    expect(resolveCodexRouteSection("/codex/editor", new URLSearchParams("bookId=v2&entityId=e1&fieldId=f1"))).toBe("entries");
    expect(CODEX_SECTION_LABELS.templates).toBe("Personalização");
    expect(codexProjectFromParams(new URLSearchParams("bookId=v2&view=overview"))).toEqual({ kind: "book", id: "v2" });
    expect(codexProjectFromParams(new URLSearchParams("seriesId=s1"))).toEqual({ kind: "series", id: "s1" });
    expect(codexProjectFromParams(new URLSearchParams("universeId=u1"))).toEqual({ kind: "universe", id: "u1" });
    expect(codexProjectFromParams(new URLSearchParams("bookId=v2&universeId=u1"))).toBeNull();
  });

  it("formats active filter summary and clear label (Lote E)", () => {
    expect(formatCodexFilterSummary({ query: "", typeFilter: "t-loc", favoritesOnly: true, statusFilter: "", types }))
      .toBe("Lugars · Favoritos");
    expect(codexFilterClearLabel({ query: "Lorian", typeFilter: "all", favoritesOnly: false, statusFilter: "" }))
      .toBe("Limpar busca");
    expect(codexFilterClearLabel({ query: "", typeFilter: "t-loc", favoritesOnly: true, statusFilter: "" }))
      .toBe("Limpar filtros");
  });
});
