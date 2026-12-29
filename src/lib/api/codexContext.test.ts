import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import * as api from "./codex";
import { createBook, deleteBook } from "./books";
import { createChapter, deleteChapter } from "./chapters";
import { createSeries } from "./series";
import { createUniverse } from "./universes";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const data = new Map<string, string>();
const profile = "local-default-id";

beforeEach(() => {
  data.clear();
  vi.mocked(invoke).mockReset();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Códice contextual API (browser mirror + IPC contract)", () => {
  it("resolves context tree without treating origin_book_id as appearance", async () => {
    const aurora = await createUniverse({ profile_id: profile, name: "Aurora" });
    const saga = await createSeries({ profile_id: profile, name: "Saga do Norte", universe_id: aurora.id });
    const vol1 = await createBook({ profile_id: profile, title: "Volume I", author_name: "Autor", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather", series_id: saga.id, universe_id: aurora.id });
    const vol2 = await createBook({ profile_id: profile, title: "Volume II", author_name: "Autor", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather", series_id: saga.id, universe_id: aurora.id });
    const free = await createBook({ profile_id: profile, title: "Avulso", author_name: "Autor", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather" });
    const ch12 = await createChapter({ book_id: vol2.id, title: "Capítulo 12", content_json: JSON.stringify({ type: "doc", blocks: [{ type: "paragraph", text: "Arthur olhou para o norte." }] }) });

    await api.createCodexEntity({ scope: { profile_id: profile, book_id: vol1.id }, kind: "lore", name: "Relíquia de origem" });
    const arthur = await api.quickCreateCodexEntity({
      scope: { profile_id: profile, book_id: vol2.id },
      name: "Arthur Valen",
      kind: "character",
      summary: "Comandante da Guarda",
      associate_book_id: vol2.id,
      associate_series_id: saga.id,
      link_chapter_id: ch12.id,
    });
    const other = await api.quickCreateCodexEntity({
      scope: { profile_id: profile, book_id: vol1.id },
      name: "Arthur de Lorian",
      kind: "character",
      associate_book_id: vol1.id,
    });

    const tree = await api.resolveCodexContextTree({ profile_id: profile, book_id: vol2.id }, ch12.id);
    expect(tree.opened_project.id).toBe(vol2.id);
    expect(tree.owner.universe_id).toBe(aurora.id);
    expect(tree.active_chapter?.id).toBe(ch12.id);
    expect(tree.root.entity_count).toBe(3);
    const sagaNode = tree.root.children.find((n) => n.id === saga.id)!;
    expect(sagaNode.entity_count).toBe(2);
    expect(sagaNode.children.find((n) => n.id === vol1.id)?.entity_count).toBe(1);
    expect(sagaNode.children.find((n) => n.id === vol2.id)?.entity_count).toBe(1);
    expect(tree.root.children.some((n) => n.id === free.id)).toBe(false);

    const search = await api.listContextualCodexEntities({
      scope: { profile_id: profile, book_id: vol2.id },
      coverage_kind: "book",
      coverage_id: vol2.id,
      chapter_id: ch12.id,
      query: "arthur",
    });
    expect(search.items.map((i) => i.entity.id)).toEqual([arthur.entity.id, other.entity.id]);
    expect(search.items[0].match_tier).toBe("chapter");
    expect(search.items[1].match_tier).toBe("rest_of_owner");

    // Removing explicit link preserves narrative link from chapter
    const updated = await api.setCodexEntityWorkLinks(
      { profile_id: profile, book_id: vol2.id },
      arthur.entity.id,
      { book_ids: [], series_ids: [] },
    );
    expect(updated.explicit_book_ids).toEqual([]);
    expect(updated.narrative_book_ids).toEqual([vol2.id]);
    expect(updated.origin_book_id).toBe(vol2.id);

    // Rejects coverage from independent book
    await expect(api.listContextualCodexEntities({
      scope: { profile_id: profile, book_id: vol2.id },
      coverage_kind: "book",
      coverage_id: free.id,
    })).rejects.toThrow(/acervo compartilhado/);
  });

  it("rolls back quick create on invalid chapter or foreign book", async () => {
    const b1 = await createBook({ profile_id: profile, title: "B1", author_name: "A", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather" });
    const b2 = await createBook({ profile_id: profile, title: "B2", author_name: "A", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather" });
    await expect(api.quickCreateCodexEntity({
      scope: { profile_id: profile, book_id: b1.id },
      name: "Falha Cap",
      kind: "character",
      link_chapter_id: "missing-ch",
    })).rejects.toThrow(/capítulo/);
    await expect(api.quickCreateCodexEntity({
      scope: { profile_id: profile, book_id: b1.id },
      name: "Falha Livro",
      kind: "character",
      associate_book_id: b2.id,
    })).rejects.toThrow(/acervo/);
    expect(await api.listCodexEntities({ profile_id: profile, book_id: b1.id })).toEqual([]);
  });

  it("tracks views without changing updated_at, writing resume states, and panel preferences", async () => {
    const book = await createBook({ profile_id: profile, title: "Eldoria", author_name: "A", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather" });
    const sheet = await api.createCodexEntity({ scope: { profile_id: profile, book_id: book.id }, kind: "character", name: "Helena" });
    const origUpdated = sheet.entity.updated_at;

    const view = await api.recordCodexEntityView({ profile_id: profile, book_id: book.id }, sheet.entity.id);
    expect(view?.view_count).toBe(1);
    expect((await api.getCodexSheet({ profile_id: profile, book_id: book.id }, sheet.entity.id)).entity.updated_at).toBe(origUpdated);
    expect((await api.listRecentCodexViews({ profile_id: profile, book_id: book.id }, 5)).length).toBe(1);

    expect((await api.getBookWritingResume(profile, book.id))?.chapter_status).toBe("no_chapters");
    const ch = await createChapter({ book_id: book.id, title: "Capítulo 17", content_json: JSON.stringify({ type: "doc", blocks: [{ type: "paragraph", text: "A última travessia começou." }] }) });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const chNext = await createChapter({ book_id: book.id, title: "Capítulo 18", content_json: JSON.stringify({ type: "doc", blocks: [{ type: "paragraph", text: "Depois." }] }) });
    await api.recordBookWritingResume({ profile_id: profile, book_id: book.id, chapter_id: ch.id, scroll_offset: 320, view_mode: "paged" });
    const latest = await api.getLatestWritingResume(profile);
    expect(latest?.chapter_id).toBe(ch.id);
    expect(latest?.chapter_status).toBe("valid");
    expect(latest?.book_word_count).toBe(5);

    await deleteChapter(ch.id);
    const missingStatus = await api.getBookWritingResume(profile, book.id);
    expect(missingStatus?.chapter_status).toBe("missing_chapter");
    expect(missingStatus?.fallback_chapter_id).toBe(chNext.id);

    await deleteChapter(chNext.id);
    expect((await api.getBookWritingResume(profile, book.id))?.chapter_status).toBe("no_chapters");

    await deleteBook(book.id);
    expect(await api.recordCodexEntityView({ profile_id: profile, book_id: book.id }, sheet.entity.id)).toBeNull();

    const defaults = await api.getCodexPanelPreferences(profile);
    expect(defaults.panel_width).toBe(340);
    await expect(api.saveCodexPanelPreferences({ profile_id: profile, panel_width: 900 })).rejects.toThrow(/320/);
    const saved = await api.saveCodexPanelPreferences({ profile_id: profile, panel_width: 368, density: "editorial", is_open_by_default: true });
    expect(saved.panel_width).toBe(368);
    expect(saved.density).toBe("editorial");
    expect(saved.is_open_by_default).toBe(true);
  });

  it("routes all new wrappers through Tauri invoke when native runtime is present", async () => {
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
    vi.mocked(invoke).mockResolvedValue(null);
    await api.resolveCodexContextTree({ profile_id: profile, book_id: "b1" }, "ch1");
    await api.listContextualCodexEntities({ scope: { profile_id: profile, book_id: "b1" }, query: "arthur" });
    await api.recordCodexEntityView({ profile_id: profile, book_id: "b1" }, "e1");
    await api.getLatestWritingResume(profile);
    await api.saveCodexPanelPreferences({ profile_id: profile, panel_width: 340 });
    expect(vi.mocked(invoke).mock.calls.map(([cmd]) => cmd)).toEqual([
      "resolve_codex_context_tree",
      "list_contextual_codex_entities",
      "record_codex_entity_view",
      "get_latest_writing_resume",
      "save_codex_panel_preferences",
    ]);
  });

  it("filters before pagination across 512 entities, resolves Zuleica, homonyms, entity_ids, and isolates profiles (Lote B)", async () => {
    const aurora = await createUniverse({ profile_id: profile, name: "Aurora" });
    const now = "2026-12-28T10:00:00.000Z";
    const entities = Array.from({ length: 509 }, (_, idx) => ({
      id: `ent-${String(idx).padStart(3, "0")}`,
      profile_id: profile,
      book_id: null,
      series_id: null,
      universe_id: aurora.id,
      kind: "character",
      name: `Figurante ${String(idx).padStart(3, "0")}`,
      summary: null,
      role: null,
      status: null,
      archetype: null,
      tags_json: "[]",
      position: idx,
      is_favorite: idx === 508,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    }));
    entities.push(
      { ...entities[0], id: "ent-zuleica-1", name: "Zuleica", position: 509, is_favorite: false },
      { ...entities[0], id: "ent-zuleica-2", name: "Zuléica", position: 510, is_favorite: true },
      { ...entities[0], id: "ent-zuleica-3", name: "Zuleica", position: 511, is_favorite: false },
    );
    data.set("my_book_writer_codex_v1", JSON.stringify({
      version: 1,
      assets: [],
      entityTypes: [],
      workLinks: [],
      entityViews: [],
      writingResumes: [],
      panelPreferences: [],
      contexts: [{ id: aurora.id, profile_id: profile, name: "Aurora", kind: "universe" }],
      categories: [],
      fields: [],
      images: [],
      templates: [],
      entities,
    }));

    const scope = { profile_id: profile, universe_id: aurora.id };
    const first500 = await api.listContextualCodexEntities({ scope, offset: 0, limit: 500 });
    expect(first500.total_count).toBe(512);
    expect(first500.items).toHaveLength(500);
    expect(first500.items.some((i) => i.entity.id === "ent-zuleica-1")).toBe(false);

    const search = await api.listContextualCodexEntities({ scope, query: "zuleica", offset: 0, limit: 50 });
    expect(search.total_count).toBe(3);
    expect(search.items.map((i) => i.entity.id).sort()).toEqual(["ent-zuleica-1", "ent-zuleica-2", "ent-zuleica-3"]);

    const favSearch = await api.listContextualCodexEntities({ scope, query: "zuleica", favorites_only: true, offset: 0, limit: 50 });
    expect(favSearch.total_count).toBe(1);
    expect(favSearch.items[0].entity.id).toBe("ent-zuleica-2");

    const byIds = await api.listContextualCodexEntities({ scope, entity_ids: ["ent-zuleica-1"], offset: 0, limit: 10 });
    expect(byIds.total_count).toBe(1);
    expect(byIds.items[0].entity.name).toBe("Zuleica");

    // Full contiguous pagination has 0 gaps and 0 duplicates.
    const seenIds = new Set<string>();
    for (let offset = 0; offset < 512; offset += 50) {
      const page = await api.listContextualCodexEntities({ scope, offset, limit: 50 });
      for (const item of page.items) {
        expect(seenIds.has(item.entity.id)).toBe(false);
        seenIds.add(item.entity.id);
      }
    }
    expect(seenIds.size).toBe(512);

    // Other profile cannot read Aurora's entities.
    await expect(api.listContextualCodexEntities({
      scope: { profile_id: "other-profile", universe_id: aurora.id },
      query: "zuleica",
    })).rejects.toThrow();
  });

  it("ensures quick_create idempotency via client_request_id without merging homonyms (Lote D)", async () => {
    const b = await createBook({ profile_id: profile, title: "Livro D", author_name: "A", format_id: "fmt-br-14x21", font_preset_id: "font-merriweather" });
    const scope = { profile_id: profile, book_id: b.id };
    const first = await api.quickCreateCodexEntity({ scope, name: "Lorian", kind: "character", client_request_id: "req-13c-1" });
    const retry = await api.quickCreateCodexEntity({ scope, name: "Lorian", kind: "character", client_request_id: "req-13c-1" });
    expect(retry.entity.id).toBe(first.entity.id);
    const homonym = await api.quickCreateCodexEntity({ scope, name: "Lorian", kind: "character", client_request_id: "req-13c-2" });
    expect(homonym.entity.id).not.toBe(first.entity.id);
    const listed = await api.listContextualCodexEntities({ scope, query: "lorian" });
    expect(listed.total_count).toBe(2);
  });
});
