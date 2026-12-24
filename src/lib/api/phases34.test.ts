import { beforeEach, describe, expect, it, vi } from "vitest";
import { createCodexEntity, saveCodexStructure } from "@/lib/api/codex";
import {
  createCodexDocumentVersion,
  deleteCodexDocumentVersion,
  getOrCreateCodexDocument,
  listCodexDocumentVersions,
  restoreCodexDocumentVersion,
  saveCodexDocument,
} from "@/lib/api/codexDocuments";
import {
  createTimelineEvent,
  deleteTimelineEvent,
  getWritingGoalsSummary,
  listBookPlotMetadata,
  listEntityAppearances,
  listTimelineEvents,
  reorderTimelineEvents,
  updateChapterPlotMetadata,
  updateWritingGoals,
} from "@/lib/api/worldbuilding";
import { saveChapterContent } from "@/lib/api/chapters";

function stubBrowserStorage() {
  const map = new Map<string, string>();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value); },
    removeItem: (key: string) => { map.delete(key); },
    clear: () => { map.clear(); },
  });
  localStorage.setItem("my_book_writer_profile", JSON.stringify({
    id: "p1", display_name: "Autora", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  }));
  localStorage.setItem("my_book_writer_books", JSON.stringify([{
    id: "b1", profile_id: "p1", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather",
    universe_id: null, series_id: null, series_volume: null, title: "Crônicas", author_name: "Autora",
    card_image_asset_id: null, position: 0, font_size_pt: 11, line_height_ratio: 1.4,
    margin_top_um: 20000, margin_bottom_um: 20000, margin_left_um: 20000, margin_right_um: 20000,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", deleted_at: null,
  }]));
  localStorage.setItem("my_book_writer_chapters", JSON.stringify([{
    id: "c1", book_id: "b1", title: "Capítulo 1", position: 0, chapter_type: "standard",
    custom_type_name: null, content_json: JSON.stringify({ text: "" }), content_schema_version: 1,
    content_revision: 0, track_changes_enabled: false,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", deleted_at: null,
  }]));
}

describe("Phases 3 & 4 browser APIs (codex documents, plot links, goals, timeline)", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    stubBrowserStorage();
  });

  it("handles codex narrative documents with revisions, snapshots and atomic restore", async () => {
    const scope = { profile_id: "p1", book_id: "b1" } as const;
    const sheet = await createCodexEntity({ scope, kind: "character", name: "Lyra" });
    const updatedSheet = await saveCodexStructure(scope, sheet.entity.id, [{
      id: sheet.categories[0].id,
      name: sheet.categories[0].name,
      fields: [{ id: null, label: "Biografia", field_type: "document", value: { type: "doc", content: [] }, config: {} }],
    }]);
    const docField = updatedSheet.fields.find((f) => f.field_type === "document")!;

    const doc = await getOrCreateCodexDocument(scope, sheet.entity.id, docField.id);
    expect(doc.title).toBe("Biografia");

    const saved1 = await saveCodexDocument(scope, doc.id, {
      expected_revision: 1,
      title: "Biografia de Lyra",
      content_json: JSON.stringify({ text: "<p>Primeiro rascunho.</p>" }),
    });
    expect(saved1.content_revision).toBe(2);

    const v1 = await createCodexDocumentVersion(scope, doc.id, "Marco inicial");
    await saveCodexDocument(scope, doc.id, {
      expected_revision: 2,
      title: "Biografia de Lyra",
      content_json: JSON.stringify({ text: "<p>Texto alterado.</p>" }),
    });

    const restored = await restoreCodexDocumentVersion(scope, doc.id, v1.id, 3);
    expect(restored.content_revision).toBe(4);
    expect(restored.content_json).toBe(v1.content_json);

    const versions = await listCodexDocumentVersions(scope, doc.id);
    expect(versions.some((v) => v.description?.includes("Antes de restaurar"))).toBe(true);
    expect(await deleteCodexDocumentVersion(scope, v1.id)).toBe(true);
  });

  it("handles chapter plot metadata, entity appearances, writing goals and timeline", async () => {
    const scope = { profile_id: "p1", book_id: "b1" } as const;
    const hero = await createCodexEntity({ scope, kind: "character", name: "Kael" });
    const city = await createCodexEntity({ scope, kind: "location", name: "Vesper" });

    await updateChapterPlotMetadata("c1", {
      plot_status: "revised",
      plot_act: "Ato 1",
      synopsis: "Encontro na praça.",
      pov_entity_id: hero.entity.id,
      location_entity_id: city.entity.id,
      linked_entity_ids: [hero.entity.id],
    });
    const metas = await listBookPlotMetadata("b1");
    expect(metas).toHaveLength(1);
    expect(metas[0].plot_status).toBe("revised");

    const appearances = await listEntityAppearances(scope, hero.entity.id);
    expect(appearances.some((a) => a.link_role === "pov")).toBe(true);
    expect(appearances.some((a) => a.link_role === "appearance")).toBe(true);

    await updateWritingGoals({ profile_id: "p1", daily_word_goal: 500, book_id: "b1", book_word_goal: 10000 });
    await saveChapterContent("c1", 0, JSON.stringify({ text: "<p>Um dois três quatro cinco.</p>" }));
    const goals = await getWritingGoalsSummary("p1", "b1");
    expect(goals.daily_word_goal).toBe(500);
    expect(goals.book_word_goal).toBe(10000);
    expect(goals.today_words).toBe(5);
    expect(goals.book_total_words).toBe(5);

    const e1 = await createTimelineEvent(scope, {
      title: "Fundação", era_label: "Ano 1", description: "Início.", chapter_id: "c1", entity_ids: [hero.entity.id],
    });
    const e2 = await createTimelineEvent(scope, {
      title: "Guerra", era_label: "Ano 50", description: "Conflito.", chapter_id: null, entity_ids: [city.entity.id],
    });
    const reordered = await reorderTimelineEvents(scope, [e2.id, e1.id]);
    expect(reordered.map((e) => e.id)).toEqual([e2.id, e1.id]);
    expect(await deleteTimelineEvent(scope, e2.id)).toBe(true);
    expect((await listTimelineEvents(scope)).map((e) => e.id)).toEqual([e1.id]);
  });
});
