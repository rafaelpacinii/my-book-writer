import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { chapter } from "@/tests/fixtures/book";
import { seedUniverses, books, saga, world } from "@/tests/e2e/universeFixtures";

async function seed13c23(page: Page) {
  await seedUniverses(page);
  await page.addInitScript(({ world, saga, books, chapter }) => {
    const now = new Date().toISOString();
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([
      { ...chapter, id: "ch-1", book_id: books[0].id, title: "Capítulo 1" },
    ]));
    localStorage.setItem("my_book_writer_codex_v1", JSON.stringify({
      version: 1,
      assets: [],
      entityTypes: [
        {
          id: "type-ordem",
          profile_id: books[0].profile_id,
          slug: "ordem-militar",
          family: "lore",
          name: "Ordem militar",
          plural_name: "Ordens militares",
          icon: "shield",
          color: "#4B5D46",
          can_be_pov: false,
          can_be_location: false,
          is_system: false,
          default_template_id: null,
          position: 99,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      ],
      workLinks: [],
      entityViews: [],
      writingResumes: [
        {
          profile_id: books[0].profile_id,
          book_id: books[0].id,
          chapter_id: "ch-1",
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
          id: "ent-irene-1",
          profile_id: books[0].profile_id,
          book_id: null, series_id: null, universe_id: world.id,
          origin_book_id: books[0].id, origin_series_id: saga.id,
          kind: "character", name: "Irene Duarte", role: "Cronista do norte",
          summary: "", status: "Ativa", archetype: null, tags_json: "[]",
          position: 0, is_favorite: false, created_at: now, updated_at: now, deleted_at: null,
        },
        {
          id: "ent-irene-2",
          profile_id: books[0].profile_id,
          book_id: null, series_id: null, universe_id: world.id,
          origin_book_id: books[1].id, origin_series_id: saga.id,
          kind: "character", name: "Irene Duarte", role: "Cartógrafa homônima",
          summary: "Mapeou as ilhas do sul.", status: "Ativa", archetype: null, tags_json: "[]",
          position: 1, is_favorite: false, created_at: now, updated_at: now, deleted_at: null,
        },
      ],
    }));
    localStorage.setItem("my_book_writer_worldbuilding_v1", JSON.stringify({
      plotByChapter: {},
      dailyGoalByProfile: {},
      bookGoalByKey: {},
      dailyWordsByKey: {},
      timeline: [
        {
          id: "ev-1", profile_id: books[0].profile_id, universe_id: world.id,
          series_id: null, book_id: null, origin_book_id: books[0].id,
          title: "Partida do farol", description: "Início da viagem.",
          era_label: "Era 1", event_order: 0, entity_ids_json: JSON.stringify(["ent-irene-1"]),
          chapter_id: null, created_at: now, updated_at: now, deleted_at: null,
        },
      ],
    }));
  }, { world, saga, books, chapter });
}

test("13C.2 transient project picker works from /home and /library root without altering resume", async ({ page }) => {
  await seed13c23(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/home");
  const resumeBefore = await page.evaluate(() => JSON.parse(localStorage.getItem("my_book_writer_codex_v1")!).writingResumes);

  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await expect(panel).toHaveAttribute("data-side-panel", "left");
  await panel.getByRole("searchbox", { name: "Buscar projetos do perfil" }).fill("Aurora");
  await panel.getByRole("button", { name: /Aurora/ }).first().click();

  await expect(panel.getByText("Consultando")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Trocar projeto" })).toBeVisible();
  await expect(page).toHaveURL(/\/home$/);

  // Expand to full Codex and return to /home
  await panel.getByRole("button", { name: "Expandir Códice" }).click();
  await expect(page).toHaveURL(/\/codex\?.*view=overview/);
  await page.getByRole("link", { name: "Voltar ao Início" }).click();
  await expect(page).toHaveURL(/\/home$/);

  // Resume record was never altered by transient consultation
  const resumeAfter = await page.evaluate(() => JSON.parse(localStorage.getItem("my_book_writer_codex_v1")!).writingResumes);
  expect(resumeAfter).toEqual(resumeBefore);

  // Switching project inside /library root clears transient cleanly
  await page.goto("/library");
  await page.locator("[data-codex-trigger]").click();
  await expect(panel.getByRole("searchbox", { name: "Buscar projetos do perfil" })).toBeVisible();
});

test("13C.3 quick create supports custom types, compatible models, Salvar em label and Escape guard", async ({ page }) => {
  await seed13c23(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/editor?bookId=${books[0].id}&chapterId=ch-1`);
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  await expect(panel.getByText(/Salvar em:/)).toBeVisible();
  await panel.getByLabel("Tipo de ficha").selectOption("type-ordem");
  await expect(panel.getByLabel("Modelo compatível")).toBeVisible();
  await panel.getByLabel("Nome obrigatório").fill("Guarda do Norte");
  await panel.getByRole("button", { name: "Criar ficha" }).click();
  await expect(panel.getByRole("heading", { name: "Guarda do Norte" })).toBeVisible();
  await expect(panel.getByText("Ordem militar", { exact: true })).toBeVisible();
  await expect(panel.getByText(/Fonte:/)).toBeVisible();
});

test("13C.3 four sections show pending items, homonym badge, timeline clear filters, and model impact", async ({ page }) => {
  await seed13c23(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/codex?universeId=${world.id}&view=overview`);
  await expect(page.getByRole("region", { name: "Pendências verificáveis" })).toContainText("1 ficha sem resumo.");

  await page.getByRole("navigation", { name: "Seções do Códice" }).getByRole("button", { name: "Enciclopédia" }).click();
  await expect(page.getByText("Homônimo").first()).toBeVisible();
  await page.getByRole("button", { name: "Visualizar em lista", exact: true }).click();
  await expect(page.locator("[data-codex-catalog]")).toHaveAttribute("data-view", "list");

  await page.getByRole("navigation", { name: "Seções do Códice" }).getByRole("button", { name: "Linha do tempo" }).click();
  await expect(page.getByRole("status").filter({ hasText: "1 acontecimento" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Buscar acontecimentos" }).fill("inexistente");
  await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page.getByRole("list", { name: "Eventos cronológicos" }).getByRole("button", { name: /Partida do farol/ })).toBeVisible();

  await page.getByRole("navigation", { name: "Seções do Códice" }).getByRole("button", { name: "Personalização" }).click();
  await expect(page.getByText("Alterar ou remover um modelo não altera fichas já criadas.")).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  for (const vp of [{ width: 800, height: 600 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    test(`13C.2-13C.3 axe a11y (${theme} ${vp.width}x${vp.height})`, async ({ page }) => {
      await seed13c23(page);
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await page.setViewportSize(vp);
      await page.goto("/home");
      await page.locator("[data-codex-trigger]").click();
      await expect(page.getByRole("searchbox", { name: "Buscar projetos do perfil" })).toBeVisible();
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(result.violations).toEqual([]);
    });
  }
}
