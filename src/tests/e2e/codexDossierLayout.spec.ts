import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { seedUniverses } from "@/tests/e2e/universeFixtures";

async function createAyla(page: Page) {
  await seedUniverses(page);
  await page.goto("/codex?universeId=world");
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Nome da ficha").fill("Ayla de Aurora");
  await page.getByRole("dialog").getByRole("button", { name: "Criar ficha", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ayla de Aurora" })).toBeVisible();
}

test("800x600 keeps name, gallery access, active category and first value in viewport with <= 1 line shift between 0 and 1 image", async ({ page }) => {
  await createAyla(page);
  await page.getByRole("textbox", { name: "Nome de nascimento", exact: true }).fill("Ayla Vilar");
  await page.getByRole("button", { name: "Salvar campos", exact: true }).click();
  await expect(page.getByText("Categorias e campos salvos.")).toBeVisible();

  await page.setViewportSize({ width: 800, height: 600 });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Ayla de Aurora" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Adicionar imagens" }).first()).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("tablist", { name: "Categorias da ficha" })).toBeInViewport({ ratio: 1 });
  const firstVal = page.locator("[data-codex-value]").first();
  await expect(firstVal).toHaveText("Ayla Vilar");
  await expect(firstVal).toBeInViewport({ ratio: 1 });
  const topZeroImg = Math.round((await firstVal.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Attach 1 image via narrow shortcut and verify <= 1 summary line shift (<= 24px)
  await page.getByRole("group", { name: "Atalhos de referência" }).getByRole("button", { name: "Adicionar imagens" }).click();
  await page.getByRole("region", { name: "Galeria da ficha" }).getByLabel("Selecionar imagens da ficha").setInputFiles("public/icon-192.png");
  await expect(page.getByRole("region", { name: "Galeria da ficha" }).getByRole("button", { name: /^Ver imagem / })).toHaveCount(1);
  await page.getByRole("button", { name: "Fechar painel" }).click();
  await expect(firstVal).toBeInViewport({ ratio: 1 });
  const topOneImg = Math.round((await firstVal.boundingBox())!.y);
  expect(Math.abs(topOneImg - topZeroImg)).toBeLessThanOrEqual(24);
});

test("independent identity and fields drafts persist across panel toggles, tab switches and separate saves", async ({ page }) => {
  await createAyla(page);
  await page.getByRole("textbox", { name: "Nome de nascimento", exact: true }).fill("Ayla Vilar");
  await page.getByRole("button", { name: "Editar identidade", exact: true }).click();
  await page.getByLabel("Status", { exact: true }).fill("Em viagem");
  await page.getByRole("button", { name: "Fechar painel" }).click();

  // Both independent pending badges must remain visible
  await expect(page.getByRole("button", { name: /Identidade não salva/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Campos não salvos/ })).toBeVisible();

  // Edit mode stays active when switching categories
  await page.getByRole("tablist", { name: "Categorias da ficha" }).getByRole("tab", { name: "Psicologia" }).click();
  await expect(page.getByRole("button", { name: "Concluir edição" })).toBeVisible();

  // Saving fields must NOT clear unsaved identity
  await page.getByRole("button", { name: "Salvar campos", exact: true }).click();
  await expect(page.getByText("Categorias e campos salvos.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Identidade não salva/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Campos não salvos/ })).toHaveCount(0);

  // Reopen identity via pending badge and verify draft survived
  await page.getByRole("button", { name: /Identidade não salva/ }).click();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("Em viagem");
});

test("category jump menu handles 12 categories and Escape closes inner gallery modal before closing panel", async ({ page }) => {
  await createAyla(page);
  for (let i = 1; i <= 8; i++) {
    await page.getByRole("button", { name: "Nova categoria", exact: true }).click();
    const dlg = page.getByRole("dialog", { name: "Nova categoria" });
    await dlg.getByLabel("Nome da categoria").fill(`Arco Narrativo ${i}`);
    await dlg.getByRole("button", { name: "Adicionar categoria" }).click();
  }
  await page.getByRole("button", { name: /Todas as categorias \(12\)/ }).click();
  await page.getByLabel("Filtrar categorias").fill("Arco Narrativo 8");
  await page.getByRole("group", { name: "Índice de categorias" }).getByRole("button", { name: /Arco Narrativo 8/ }).click();
  await expect(page.getByRole("region", { name: "Dados da ficha" }).getByRole("tabpanel")).toContainText("Arco Narrativo 8");

  // Layered Escape on gallery removal modal -> gallery panel
  const galleryTrigger = page.getByRole("region", { name: "Resumo da galeria" }).getByRole("button", { name: "Adicionar" }).first();
  await galleryTrigger.click();
  await page.getByRole("region", { name: "Galeria da ficha" }).getByLabel("Selecionar imagens da ficha").setInputFiles("public/icon-192.png");
  await page.getByRole("region", { name: "Galeria da ficha" }).getByRole("button", { name: "Remover imagem", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Remover imagem?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Remover imagem?" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Galeria da ficha" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Galeria da ficha" })).toHaveCount(0);
});

test("appearances card distinguishes load failure and recovers on retry", async ({ page }) => {
  await seedUniverses(page);
  await page.addInitScript(() => {
    let failCount = 0;
    const orig = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string) {
      if (key === "my_book_writer_worldbuilding_v1" && window.location.pathname.startsWith("/codex/sheet") && document.querySelector('[aria-label="Aparições no manuscrito"]') && failCount < 2) {
        failCount += 1;
        throw new Error("Falha simulada de leitura");
      }
      return orig.call(this, key);
    };
  });
  await page.goto("/codex?universeId=world");
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Nome da ficha").fill("Ayla Retry");
  await page.getByRole("dialog").getByRole("button", { name: "Criar ficha", exact: true }).click();
  const appRegion = page.getByRole("region", { name: "Aparições no manuscrito" });
  await expect(appRegion.getByRole("alert")).toBeVisible();
  await appRegion.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(appRegion.getByText("Nenhuma aparição vinculada aos capítulos.")).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  for (const [width, height] of [[1440, 900], [1920, 1080]] as const) {
    test(`wide dossier layout is accessible and has no overflow in ${theme} at ${width}x${height}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await page.setViewportSize({ width, height });
      await createAyla(page);
      await expect(page.getByRole("region", { name: "Resumo da galeria" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Aparições no manuscrito" })).toBeVisible();
      await expect(page.getByRole("region", { name: "Vínculos entre fichas" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(axe.violations).toEqual([]);
    });
  }
}
