import type { Page } from "@playwright/test";
import { book, chapter } from "@/tests/fixtures/book";
import { books, saga, seedUniverses, world } from "@/tests/e2e/universeFixtures";

export const ZULEICA_ID_1 = "ent-zuleica-1";
export const ZULEICA_ID_2 = "ent-zuleica-2";
export const ZULEICA_ID_3 = "ent-zuleica-3";
export const LORIAN_ID = "ent-lorian-1";
export const OLD_SHEET_ID = "ent-old-1";
export const NEW_SHEET_ID = "ent-new-1";
export const DOC_FIELD_ID = "fld-old-doc";

export async function seed512Codex(page: Page) {
  await seedUniverses(page);
  await page.addInitScript(({ world, saga, books, chapter, ZULEICA_ID_1, ZULEICA_ID_2, ZULEICA_ID_3, LORIAN_ID }) => {
    if (sessionStorage.getItem("codex13c-512-seeded")) return;
    sessionStorage.setItem("codex13c-512-seeded", "yes");
    const paragraph = "Já era manhã na outra margem. A água cobria as pedras.";
    const html = ("<p>" + paragraph + "</p>").repeat(96);
    const chV2 = {
      ...chapter,
      id: "ch-v2-96",
      book_id: books[1].id,
      title: "Capítulo 42 — Margem",
      content_revision: 1,
      content_json: JSON.stringify({ type: "doc", html }),
    };
    const chV1 = { ...chapter, id: "ch-v1-1", book_id: books[0].id, title: "Capítulo 1" };
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([chV1, chV2]));

    const now = "2026-12-28T10:00:00.000Z";
    const profileId = books[0].profile_id;
    const entities = Array.from({ length: 508 }, (_, idx) => ({
      id: `ent-${String(idx).padStart(3, "0")}`,
      profile_id: profileId,
      book_id: null,
      series_id: null,
      universe_id: world.id,
      origin_book_id: books[0].id,
      origin_series_id: saga.id,
      kind: "character",
      name: `Figurante ${String(idx).padStart(3, "0")}`,
      role: "Aldeão",
      summary: null,
      status: "Ativo",
      archetype: null,
      tags_json: "[]",
      position: idx,
      is_favorite: false,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    }));

    entities.push(
      {
        ...entities[0],
        id: LORIAN_ID,
        name: "Lorian de Valem",
        role: "Cartógrafo",
        position: 508,
        is_favorite: false,
        updated_at: "2026-12-28T09:00:00.000Z",
      },
      { ...entities[0], id: ZULEICA_ID_1, name: "Zuleica", role: "Astrônoma da Torre", position: 509, is_favorite: false },
      { ...entities[0], id: ZULEICA_ID_2, name: "Zuléica", role: "Boticária do Sul", position: 510, is_favorite: true },
      { ...entities[0], id: ZULEICA_ID_3, name: "Zuleica", role: "Guardiã do Farol", position: 511, is_favorite: false },
    );

    const catId = "cat-lorian-refs";
    const fieldId = "fld-lorian-ref";
    const store = {
      version: 1,
      assets: [],
      entityTypes: [],
      workLinks: [
        { id: "wl-lorian", profile_id: profileId, entity_id: LORIAN_ID, book_id: books[1].id, series_id: saga.id, created_at: now },
      ],
      entityViews: [],
      writingResumes: [],
      panelPreferences: [],
      contexts: [{ id: world.id, profile_id: profileId, name: world.name, kind: "universe" }],
      categories: [
        { id: catId, entity_id: LORIAN_ID, name: "Vínculos", position: 0, created_at: now, updated_at: now, deleted_at: null },
      ],
      fields: [
        {
          id: fieldId,
          category_id: catId,
          label: "Aliada",
          field_type: "reference",
          value_json: JSON.stringify([ZULEICA_ID_1]),
          config_json: "{}",
          position: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      ],
      images: [],
      templates: [],
      entities,
    };
    localStorage.setItem("my_book_writer_codex_v1", JSON.stringify(store));
  }, { world, saga, books, chapter, ZULEICA_ID_1, ZULEICA_ID_2, ZULEICA_ID_3, LORIAN_ID });
}

export async function seedSmallCodex(page: Page, options: { archived?: boolean; empty?: boolean } = {}) {
  await seedUniverses(page);
  await page.addInitScript(({ world, saga, books, options, OLD_SHEET_ID, NEW_SHEET_ID, DOC_FIELD_ID }) => {
    if (sessionStorage.getItem("codex13c-small-seeded")) return;
    sessionStorage.setItem("codex13c-small-seeded", "yes");
    const profileId = books[0].profile_id;
    if (options.archived) {
      localStorage.setItem("my_book_writer_universes", JSON.stringify([
        { ...world, deleted_at: "2026-12-20T00:00:00.000Z" },
      ]));
    }
    const entities = options.empty ? [] : [
      {
        id: OLD_SHEET_ID,
        profile_id: profileId,
        book_id: null,
        series_id: null,
        universe_id: world.id,
        origin_book_id: books[0].id,
        origin_series_id: saga.id,
        kind: "character",
        name: "Personagem Antiga",
        role: "Cronista",
        summary: "Criada há mais tempo.",
        status: "Ativa",
        archetype: null,
        tags_json: "[]",
        position: 0,
        is_favorite: false,
        created_at: "2026-01-01T10:00:00.000Z",
        updated_at: "2026-01-01T10:00:00.000Z",
        deleted_at: null,
      },
      {
        id: NEW_SHEET_ID,
        profile_id: profileId,
        book_id: null,
        series_id: null,
        universe_id: world.id,
        origin_book_id: books[1].id,
        origin_series_id: saga.id,
        kind: "character",
        name: "Personagem Recente",
        role: "Exploradora",
        summary: "Editada por último.",
        status: "Ativa",
        archetype: null,
        tags_json: "[]",
        position: 1,
        is_favorite: false,
        created_at: "2026-12-27T10:00:00.000Z",
        updated_at: "2026-12-27T10:00:00.000Z",
        deleted_at: null,
      },
    ];
    localStorage.setItem("my_book_writer_codex_v1", JSON.stringify({
      version: 1,
      assets: [],
      entityTypes: [],
      workLinks: [],
      entityViews: [],
      writingResumes: [],
      panelPreferences: [],
      contexts: [{ id: world.id, profile_id: profileId, name: world.name, kind: "universe" }],
      categories: options.empty ? [] : [
        { id: "cat-old-doc", entity_id: OLD_SHEET_ID, name: "Notas", position: 0, created_at: "2026-01-01T10:00:00.000Z", updated_at: "2026-01-01T10:00:00.000Z", deleted_at: null },
      ],
      fields: options.empty ? [] : [
        {
          id: DOC_FIELD_ID,
          category_id: "cat-old-doc",
          label: "Crônica",
          field_type: "document",
          value_json: JSON.stringify({ type: "doc", html: "<p>Relato sintético.</p>" }),
          config_json: "{}",
          position: 0,
          created_at: "2026-01-01T10:00:00.000Z",
          updated_at: "2026-01-01T10:00:00.000Z",
          deleted_at: null,
        },
      ],
      images: [],
      templates: [],
      entities,
    }));
  }, { world, saga, books, options, OLD_SHEET_ID, NEW_SHEET_ID, DOC_FIELD_ID });
}

export async function replaceCodexState(page: Page, options: { archived?: boolean; empty?: boolean }) {
  await page.evaluate(({ world, books, options }) => {
    const stamp = options.archived ? "2026-12-20T00:00:00.000Z" : null;
    localStorage.setItem("my_book_writer_universes", JSON.stringify([
      { ...world, deleted_at: stamp },
    ]));
    localStorage.setItem("my_book_writer_books", JSON.stringify(
      books.map((b) => (b.id === books[1].id ? { ...b, deleted_at: stamp } : b)),
    ));
    if (options.empty) {
      localStorage.setItem("my_book_writer_codex_v1", JSON.stringify({
        version: 1, assets: [], entityTypes: [], workLinks: [], entityViews: [],
        writingResumes: [], panelPreferences: [],
        contexts: [{ id: world.id, profile_id: books[0].profile_id, name: world.name, kind: "universe" }],
        categories: [], fields: [], images: [], templates: [], entities: [],
      }));
    }
  }, { world, books, options });
}

export const defaultBookId = book.id;
