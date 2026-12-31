import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { seedUniverses, world } from "@/tests/e2e/universeFixtures";
import { createCompleteSheet, enterSheetEditMode } from "@/tests/e2e/codexSheetFactory";

test("14.1–14.4 full creation validates required fields, preserves drafts, stages C05 image, and opens in read mode", async ({ page }) => {
  await seedUniverses(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/codex?universeId=${world.id}&view=overview`);

  // Draft stays unpublished and blocks missing required fields
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await expect(page).toHaveURL(/\/codex\/new\?/);
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByLabel("Nome da ficha").fill("   ");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo localmente.")).toBeVisible();

  await page.getByRole("navigation", { name: "Etapas da criação" }).getByRole("button", { name: /Revisão/ }).click();
  await page.getByRole("button", { name: "Concluir ficha" }).click();
  // Jumps back to invalid step (Identidade)
  await expect(page.getByRole("region", { name: "Identidade" })).toBeVisible();

  // Leave and verify Retomar rascunho banner appears
  await page.getByLabel("Nome da ficha").fill("Helena Rascunho");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo localmente.")).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao Códice" }).click();
  await expect(page.getByRole("region", { name: "Rascunho em andamento" })).toContainText("Helena Rascunho");

  // Resume and discard cleanly
  await page.getByRole("link", { name: "Retomar rascunho" }).click();
  await expect(page.getByLabel("Nome da ficha")).toHaveValue("Helena Rascunho");
  await page.getByRole("button", { name: "Descartar rascunho" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Descartar/ }).click();
  await expect(page).toHaveURL(/\/codex\?/);
  await expect(page.getByRole("region", { name: "Rascunho em andamento" })).toHaveCount(0);

  // Full valid creation with scale=0 and staged image opens in Read mode
  await createCompleteSheet(page, {
    name: "Irene Duarte",
    role: "Cronista",
    summary: "Guardou os mapas do farol.",
    scale: 0,
    attachImagePath: "public/icon-192.png",
  });
  await expect(page.getByRole("region", { name: "Resumo da galeria" })).toHaveAttribute("data-gallery-mode", "read");
  await expect(page.getByRole("button", { name: "Salvar campos" })).toHaveCount(0);

  // Enter edit mode -> toolbar & C02 drag handles appear -> Escape exits cleanly
  await enterSheetEditMode(page);
  await expect(page.getByRole("button", { name: "Salvar campos" })).toBeVisible();
  await expect(page.locator("[data-drag-handle]").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Salvar campos" })).toHaveCount(0);
});

test("14.4 legacy empty sheet opens in read mode and archived codex hides edit actions", async ({ page }) => {
  await seedUniverses(page);
  await page.addInitScript(({ world }) => {
    const now = new Date().toISOString();
    localStorage.setItem("my_book_writer_universes", JSON.stringify([{ ...world, deleted_at: now }]));
    localStorage.setItem("my_book_writer_codex_v1", JSON.stringify({
      version: 1,
      assets: [],
      entityTypes: [],
      workLinks: [],
      entityViews: [],
      writingResumes: [],
      panelPreferences: [],
      contexts: [],
      categories: [{ id: "cat-1", entity_id: "ent-legacy", name: "Dados gerais", position: 0, created_at: now, updated_at: now, deleted_at: null }],
      fields: [{ id: "fld-1", category_id: "cat-1", label: "Origem", field_type: "short_text", value_json: JSON.stringify(""), config_json: "{}", position: 0, created_at: now, updated_at: now, deleted_at: null }],
      images: [],
      templates: [],
      entities: [{
        id: "ent-legacy", profile_id: "local-default-id",
        book_id: null, series_id: null, universe_id: world.id,
        origin_book_id: null, origin_series_id: null,
        kind: "character", name: "Legado Vazio", role: null,
        summary: null, status: null, archetype: null, tags_json: "[]",
        position: 0, is_favorite: false, created_at: now, updated_at: now, deleted_at: null,
      }],
    }));
  }, { world });

  await page.goto(`/codex/sheet?universeId=${world.id}&entityId=ent-legacy`);
  await expect(page.getByRole("heading", { level: 1, name: "Legado Vazio" })).toBeVisible();
  await expect(page.getByText("Nenhum campo preenchido nesta ficha.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Editar ficha" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Editar identidade" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Novo campo" })).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  for (const vp of [{ width: 800, height: 600 }, { width: 1440, height: 900 }]) {
    test(`14 axe a11y on /codex/new (${theme} ${vp.width}x${vp.height})`, async ({ page }) => {
      await seedUniverses(page);
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await page.setViewportSize(vp);
      await page.goto(`/codex/new?universeId=${world.id}`);
      await expect(page.getByRole("heading", { level: 1, name: "Nova ficha" })).toBeVisible();
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(result.violations).toEqual([]);
    });
  }
}
