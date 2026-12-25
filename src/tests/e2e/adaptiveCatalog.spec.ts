import { test, expect } from "@/tests/e2e/fixtures";
import { seedDesktop } from "@/tests/e2e/panelWorkspaceFixtures";

for (const library of [true, false]) {
  const route = library ? "/library" : "/codex?universeId=world";
  test(`adaptive grid and list preserve filters in ${route}`, async ({ page }) => {
    await seedDesktop(page);
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto(route);
    const catalog = page.locator(library ? "[data-library-catalog]" : "[data-codex-catalog]");
    const filters = page.getByRole("button", { name: library ? /Navegação e filtros/ : /Contexto e filtros/ });
    const search = page.getByLabel(library ? "Buscar por título ou autor" : "Buscar fichas");
    const firstTitle = catalog.getByRole("article").first().getByRole("heading").first();
    const grid = catalog.getByRole("button", { name: "Visualizar em grade" });
    const list = catalog.getByRole("button", { name: "Visualizar em lista" });
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    await expect(search).toBeHidden();
    await expect(firstTitle).toBeInViewport({ ratio: 1 });
    await filters.click();
    const query = library ? "Avulso" : "Aurora 18";
    await search.fill(query);
    await expect(catalog.getByRole("article")).toHaveCount(1);
    await filters.click();
    await expect(firstTitle).toBeInViewport({ ratio: 1 });
    await list.focus();
    await page.keyboard.press("Enter");
    await expect(list).toHaveAttribute("aria-pressed", "true");
    await expect(filters).toBeHidden();
    await expect(search).toHaveValue(query);
    await expect(search).toBeVisible();
    await expect(firstTitle).toBeInViewport({ ratio: 1 });
    await grid.click();
    await expect(search).toBeHidden();
    await expect(firstTitle).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(search).toBeVisible();
    await expect(search).toHaveValue(query);
  });
}
