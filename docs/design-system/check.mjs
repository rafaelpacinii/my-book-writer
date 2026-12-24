import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ offline: true, reducedMotion: "reduce" });
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => errors.push(request.url().slice(0, 90)));
  await page.goto(pathToFileURL("docs/testes/catalogo-editorial.html").href);
  const button = name => page.getByRole("button", { name, exact: true });
  const title = page.getByLabel("Título do capítulo");
  const state = page.getByLabel("Simular estado da coleção");
  await mkdir("docs/testes/catalogo", { recursive: true });
  for (const [width, height] of [[800, 600], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const dark of [false, true]) {
      const theme = dark ? "escuro" : "claro";
      await expect(page.locator(".swatches li").first()).toContainText(dark ? "#171816" : "#F4F3EF");
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ path: `docs/testes/catalogo/${theme}-${width}.png`, fullPage: true });
      await button("Usar tema " + (dark ? "claro" : "escuro")).click();
    }
  }
  await button("Abrir diálogo").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Abrir diálogo")).toBeFocused();
  await title.fill("");
  await expect(button("Aplicar exemplo")).toBeDisabled();
  await button("Redefinir").click();
  await button("Aplicar exemplo").click();
  await expect(page.getByText(/Alteração simulada/)).toBeVisible();
  await state.selectOption("loading");
  await expect(page.locator(".skeleton-pulse")).toBeVisible();
  for (const [value, action] of [["empty", "Criar capítulo de exemplo"],
    ["filtered", "Limpar busca"], ["error", "Tentar novamente"]]) {
    await state.selectOption(value);
    await button(action).click();
    await expect(state).toHaveValue("success");
  }
  expect(errors).toEqual([]);
  console.log("Catálogo offline validado em seis combinações de tema e janela.");
} finally {
  await browser.close();
}
