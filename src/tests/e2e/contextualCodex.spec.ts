import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { book, chapter } from "@/tests/fixtures/book";
import { seedUniverses, books, saga, world } from "@/tests/e2e/universeFixtures";
import { editorURL } from "./pagedEditor";

async function seedContextualCodex(page: import("@playwright/test").Page) {
  await seedUniverses(page);
  await page.addInitScript(({ world, saga, books, chapter }) => {
    const ch12 = {
      ...chapter,
      id: "ch-12",
      book_id: books[1].id,
      title: "Capítulo 12 — Vigília na Fortaleza",
      content_json: JSON.stringify({
        type: "doc",
        html: "<p>O vento cortava a Fortaleza do Norte quando Arthur apoiou a mão sobre o mapa.</p>".repeat(3),
      }),
    };
    const ch1 = { ...chapter, id: "ch-1", book_id: books[0].id, title: "Capítulo 1" };
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([ch1, ch12]));
    const now = new Date().toISOString();
    const store = {
      version: 1,
      assets: [],
      entityTypes: [],
      workLinks: [
        { id: "wl-arthur", profile_id: books[0].profile_id, entity_id: "ent-arthur", book_id: books[1].id, series_id: saga.id, created_at: now },
        { id: "wl-sul", profile_id: books[0].profile_id, entity_id: "ent-sul", book_id: books[0].id, series_id: saga.id, created_at: now },
      ],
      entityViews: [],
      writingResumes: [
        {
          profile_id: books[0].profile_id,
          book_id: books[1].id,
          chapter_id: "ch-12",
          scroll_offset: 0,
          selection_start: null,
          selection_end: null,
          selection_direction: null,
          view_mode: "continuous",
          last_opened_at: now,
          updated_at: now,
        },
      ],
      panelPreferences: [],
      contexts: [],
      categories: [],
      fields: [],
      images: [],
      templates: [],
      entities: [
        {
          id: "ent-arthur",
          profile_id: books[0].profile_id,
          book_id: null,
          series_id: null,
          universe_id: world.id,
          origin_book_id: books[1].id,
          origin_series_id: saga.id,
          kind: "character",
          name: "Arthur Valen",
          role: "Comandante da Guarda Real",
          summary: "Defende o Passo Alto.",
          status: "Ativo",
          archetype: null,
          tags_json: "[]",
          position: 0,
          is_favorite: true,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
        {
          id: "ent-sul",
          profile_id: books[0].profile_id,
          book_id: null,
          series_id: null,
          universe_id: world.id,
          origin_book_id: books[0].id,
          origin_series_id: saga.id,
          kind: "character",
          name: "Arthur de Lorian",
          role: "Almirante mercante",
          summary: "Opera a frota do sul.",
          status: "Ativo",
          archetype: null,
          tags_json: "[]",
          position: 1,
          is_favorite: false,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      ],
    };
    localStorage.setItem("my_book_writer_codex_v1", JSON.stringify(store));
    const worldState = {
      plotByChapter: {
        "ch-12": {
          chapter_id: "ch-12",
          plot_status: "draft",
          plot_act: "Ato 1",
          synopsis: "",
          pov_entity_id: "ent-arthur",
          location_entity_id: null,
          linked_entity_ids: ["ent-arthur"],
          updated_at: now,
        },
      },
      dailyGoalByProfile: {},
      bookGoalByKey: {},
      dailyWordsByKey: {},
      timeline: [],
    };
    localStorage.setItem("my_book_writer_worldbuilding_v1", JSON.stringify(worldState));
  }, { world, saga, books, chapter });
}

test("sidebar Codex stays disabled on settings/new-book and opens project picker on /home and /library root", async ({ page }) => {
  await seedContextualCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  const codexBtn = nav.locator("[data-codex-trigger]");

  await page.goto("/settings");
  await expect(codexBtn).toHaveAttribute("aria-disabled", "true");
  await codexBtn.focus();
  await expect(page.getByRole("tooltip")).toContainText("Abra um universo, uma série ou um livro na Biblioteca");
  await codexBtn.press("Enter");
  await expect(page.locator("#contextual-codex-panel")).toHaveCount(0);

  await page.goto("/books/new");
  await expect(codexBtn).toHaveAttribute("aria-disabled", "true");

  await page.goto("/home");
  await expect(codexBtn).not.toHaveAttribute("aria-disabled", "true");
  await codexBtn.click();
  await expect(page.locator("#contextual-codex-panel")).toHaveAttribute("data-side-panel", "left");
  await expect(page.getByRole("searchbox", { name: "Buscar projetos do perfil" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#contextual-codex-panel")).toHaveCount(0);

  await page.goto("/library");
  await expect(codexBtn).not.toHaveAttribute("aria-disabled", "true");
  await codexBtn.click();
  await expect(page.getByRole("searchbox", { name: "Buscar projetos do perfil" })).toBeVisible();
});

test("end-to-end proof: Library resume -> Volume II editor -> sidebar Codex -> expand to Aurora -> Escape preserves cursor", async ({ page }) => {
  await seedContextualCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/library");

  // Resume strip directly opens Chapter 12 of Volume 2
  const resume = page.getByRole("region", { name: "Continuar escrevendo" });
  await expect(resume).toContainText("Volume 2");
  await expect(resume).toContainText("Capítulo 12");
  await resume.getByRole("link", { name: "Continuar escrevendo" }).click();
  await expect(page).toHaveURL(/\/books\/editor\?bookId=v2&chapterId=ch-12/);

  // Focus a specific word in the editor before opening Codex
  const editor = page.locator('[contenteditable="true"]');
  await expect(editor).toBeVisible();
  await editor.evaluate((el) => {
    const p = el.querySelector("p")!;
    (el as HTMLElement).focus();
    const text = p.firstChild!;
    getSelection()!.setBaseAndExtent(text, 20, text, 29);
  });

  // Open contextual Codex from permanent sidebar button
  const codexBtn = page.locator("[data-codex-trigger]");
  await expect(codexBtn).not.toHaveAttribute("aria-disabled", "true");
  await codexBtn.click();
  await expect(codexBtn).toHaveAttribute("data-codex-active", "true");

  const panel = page.locator("#contextual-codex-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("button", { name: /Arthur Valen/ })).toBeVisible();

  // Open Arthur Valen detail (Composition B editorial)
  await panel.getByRole("button", { name: /Arthur Valen/ }).click();
  await expect(panel.getByRole("heading", { name: "Arthur Valen" })).toBeVisible();
  await expect(panel.getByText("Vinculado ao capítulo")).toBeVisible();

  // Back to list via Escape, search Arthur across universe (no category filter required)
  await page.keyboard.press("Escape");
  const search = panel.getByRole("searchbox", { name: "Buscar no Códice" });
  await search.fill("arthur");
  await expect(panel.getByRole("button", { name: /Arthur Valen/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Arthur de Lorian/ })).toBeVisible();

  // Layered Escape: clear search -> close panel -> restore editor focus & selection
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(editor).toBeFocused();
  expect(await page.evaluate(() => getSelection()!.toString().length)).toBeGreaterThan(0);

  // URL never changed to another book
  await expect(page).toHaveURL(/bookId=v2&chapterId=ch-12/);
});

test("quick create detects homonyms and expands cleanly to full Codex", async ({ page }) => {
  await seedContextualCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/editor?bookId=${books[1].id}&chapterId=ch-12`);
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  await panel.getByLabel("Nome obrigatório").fill("arthur valen");
  await expect(panel.getByRole("status")).toContainText("Possíveis homônimos");
  await panel.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("dialog", { name: "Descartar alterações?" }).getByRole("button", { name: "Descartar e voltar" }).click();
  await expect(panel.getByRole("searchbox", { name: "Buscar no Códice" })).toBeVisible();

  // Expand to full Codex and return to chapter
  await panel.getByRole("button", { name: "Expandir Códice" }).click();
  await expect(page).toHaveURL(/\/codex\?bookId=v2&view=overview/);
  await expect(page.getByRole("navigation", { name: "Seções do Códice" })).toContainText("Personalização");
  await expect(page.getByRole("navigation", { name: "Seções do Códice" })).not.toContainText("Relações");
  await page.getByRole("link", { name: "Voltar ao capítulo" }).click();
  await expect(page).toHaveURL(/\/books\/editor\?bookId=v2&chapterId=ch-12/);
});

for (const theme of ["light", "dark"] as const) {
  for (const vp of [{ width: 800, height: 600 }, { width: 1440, height: 900 }]) {
    test(`contextual Codex passes axe WCAG 2.1 AA in ${theme} at ${vp.width}x${vp.height}`, async ({ page }) => {
      await seedContextualCodex(page);
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await page.setViewportSize(vp);
      await page.goto(`/books/editor?bookId=${books[1].id}&chapterId=ch-12`);
      await page.locator("[data-codex-trigger]").click();
      await expect(page.locator("#contextual-codex-panel")).toBeVisible();
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(result.violations).toEqual([]);
    });
  }
}

test("empty project still enables Codex creation from sidebar", async ({ page }) => {
  await page.goto(editorURL.replace("?bookId=" + book.id, "?bookId=" + book.id));
  await expect(page.locator("[data-codex-trigger]")).not.toHaveAttribute("aria-disabled", "true");
  await page.locator("[data-codex-trigger]").click();
  await expect(page.locator("#contextual-codex-panel")).toContainText("Este Códice ainda não possui fichas.");
  await expect(page.locator("#contextual-codex-panel").getByRole("button", { name: "Nova ficha", exact: true })).toBeVisible();
});
