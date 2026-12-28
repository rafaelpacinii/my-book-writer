import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { seedUniverses, world } from "@/tests/e2e/universeFixtures";

test("timeline supports free non-numeric eras, manual reorder persistence, entity links and archived read-only", async ({ page }) => {
  await seedUniverses(page);
  await page.goto("/codex?universeId=world");
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Nome da ficha").fill("Porto Norte");
  await page.getByRole("dialog").getByRole("button", { name: "Criar ficha", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Porto Norte" })).toBeVisible();

  await page.goto("/codex/timeline?universeId=world");
  for (const [title, era, desc] of [
    ["Fundação do Farol", "Era das Marés · Ano 3", "As três guildas erguem a torre."],
    ["Pacto da Neblina", "Inverno de Cinzas", "Acordo assinado no cais."],
  ]) {
    await page.getByRole("button", { name: "Novo evento" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Título do evento").fill(title);
    await dlg.getByLabel("Data ou Era ficcional").fill(era);
    await dlg.getByLabel("Descrição").fill(desc);
    await dlg.getByLabel("Porto Norte").check();
    await dlg.getByRole("button", { name: "Salvar evento" }).click();
  }

  const list = page.getByRole("list", { name: "Eventos cronológicos" });
  await expect(list.locator("li")).toHaveCount(2);
  await expect(list.locator("li").first()).toContainText("Fundação do Farol");

  // Manual reorder persists across reload
  await list.getByRole("button", { name: "Pacto da Neblina" }).click();
  await page.getByRole("button", { name: "Mover Pacto da Neblina para cima" }).click();
  await expect(list.locator("li").first()).toContainText("Pacto da Neblina");
  await page.reload();
  await expect(list.locator("li").first()).toContainText("Pacto da Neblina");

  // Entity link opens the right codex sheet
  await page.getByRole("article").getByRole("link", { name: "Porto Norte" }).click();
  await expect(page).toHaveURL(/\/codex\/sheet\?/);
  await expect(page.getByRole("heading", { level: 1, name: "Porto Norte" })).toBeVisible();

  // Archived universe preserves read-only timeline
  await page.evaluate((w) => localStorage.setItem("my_book_writer_universes", JSON.stringify([{ ...w, deleted_at: new Date().toISOString() }])), world);
  await page.goto("/codex/timeline?universeId=world");
  await expect(list.locator("li")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Novo evento" })).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  for (const [width, height] of [[800, 600], [1440, 900]] as const) {
    test(`timeline layout fits ${width}x${height} in ${theme} with zero overflow and valid accessibility`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await seedUniverses(page);
      await page.setViewportSize({ width, height });
      await page.goto("/codex/timeline?universeId=world");
      await page.getByRole("button", { name: "Novo evento" }).click();
      const dlg = page.getByRole("dialog");
      await dlg.getByLabel("Título do evento").fill("Travessia do Estreito");
      await dlg.getByLabel("Data ou Era ficcional").fill("Ano 14 da Rota");
      await dlg.getByRole("button", { name: "Salvar evento" }).click();
      await expect(page.getByRole("heading", { name: "Travessia do Estreito" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(axe.violations).toEqual([]);
    });
  }
}
