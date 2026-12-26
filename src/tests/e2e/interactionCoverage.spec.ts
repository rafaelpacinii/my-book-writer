import type { Locator, Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { mockUI } from "@/tests/e2e/uiMock";
import { book, chapter } from "@/tests/fixtures/book";

const visualSnapshot = (target: Locator) => target.evaluate((el) => {
  const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    color: s.color,
    background: s.backgroundColor,
    border: s.borderColor,
    shadow: s.boxShadow,
    textDecoration: s.textDecorationColor,
    transform: s.transform,
    x: Math.round(r.x * 10) / 10,
    y: Math.round(r.y * 10) / 10,
    width: Math.round(r.width * 10) / 10,
    height: Math.round(r.height * 10) / 10,
  };
});

async function assertHoverKeepsGeometry(page: Page, target: Locator, label: string) {
  await target.scrollIntoViewIfNeeded();
  await page.mouse.move(1400, 2);
  const before = await visualSnapshot(target);
  await target.hover();
  const after = await visualSnapshot(target);
  expect(after.width, `${label} width`).toBe(before.width);
  expect(after.height, `${label} height`).toBe(before.height);
  expect(after.x, `${label} x`).toBe(before.x);
  expect(after.y, `${label} y`).toBe(before.y);
  await page.mouse.move(1400, 2);
}

for (const theme of ["light", "dark"] as const) {
  test(`@ui @c01 ${theme} chrome geometry, motion families, drag suspension and route coverage`, async ({ page }) => {
    await mockUI(page);
    await page.addInitScript((value) => localStorage.setItem("mbw-theme-preference", value), theme);
    await page.setViewportSize({ width: 1440, height: 900 });

    const routes = [
      "/",
      "/auth",
      "/home",
      "/library",
      "/settings",
      "/books/new",
      `/books/view?bookId=${book.id}`,
      `/books/settings?bookId=${book.id}`,
      `/books/front-matter?bookId=${book.id}`,
      `/books/preview?bookId=${book.id}`,
      `/books/export?bookId=${book.id}`,
      `/books/versions?bookId=${book.id}&chapterId=${chapter.id}`,
      `/books/editor?bookId=${book.id}&chapterId=${chapter.id}`,
      "/codex",
      "/codex/timeline",
    ];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const activeTransitionAll = await page.evaluate(() =>
        Array.from(document.querySelectorAll("*"))
          .filter((el) => {
            const s = getComputedStyle(el);
            const props = s.transitionProperty.split(",").map((p) => p.trim());
            const durs = s.transitionDuration.split(",").map((d) => parseFloat(d) || 0);
            return props.some((p, idx) => p === "all" && (durs[idx] ?? durs[0] ?? 0) > 0);
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`),
      );
      expect(activeTransitionAll, `active transition-all on ${route}`).toEqual([]);
    }

    await page.goto("/library");
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);

    // Chrome geometry stays exact: header 48 px, sidebar 48 px collapsed / 216 px expanded.
    const titlebarHeight = await page.locator(".app-titlebar").evaluate((el) => el.getBoundingClientRect().height);
    expect(titlebarHeight).toBe(48);
    const collapsedWidth = await page.locator("[data-app-sidebar]").evaluate((el) => el.getBoundingClientRect().width);
    expect(collapsedWidth).toBe(48);
    await page.getByRole("button", { name: "Expandir menu", exact: true }).click();
    const expandedWidth = await page.locator("[data-app-sidebar]").evaluate((el) => el.getBoundingClientRect().width);
    expect(expandedWidth).toBe(216);

    // C01 hover without layout shift across chrome and UI families.
    const expandTargets: Array<[Locator, string]> = [
      [page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Biblioteca", exact: true }), "nav link"],
      [page.getByRole("button", { name: "Alternar tema" }), "theme toggle"],
      [page.getByRole("button", { name: "Abrir configurações do perfil" }), "profile button"],
      [page.getByRole("button", { name: "Recolher menu", exact: true }), "sidebar toggle"],
    ];
    for (const [target, label] of expandTargets) {
      await assertHoverKeepsGeometry(page, target, label);
    }

    // Back/forward disabled control stays calm.
    const forwardBtn = page.getByRole("button", { name: "Avançar", exact: true });
    if (await forwardBtn.isDisabled()) {
      expect(await forwardBtn.evaluate((el) => getComputedStyle(el).boxShadow)).toBe("none");
      expect(await forwardBtn.evaluate((el) => getComputedStyle(el).cursor)).toBe("not-allowed");
    }

    // Back button icon motion (when enabled) moves only the child SVG.
    const backBtn = page.getByRole("button", { name: "Voltar", exact: true });
    if (await backBtn.isEnabled()) {
      await backBtn.hover();
      await expect.poll(() => backBtn.locator("svg").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
      await page.mouse.move(1400, 2);
      await expect.poll(() => backBtn.locator("svg").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    }

    // Drag suspension (C01 <-> C02): cover lift stops while body[data-drag-active="true"].
    const card = page.locator(".book-card").first();
    const cover = card.locator(".book-object");
    await page.evaluate(() => { document.body.dataset.dragActive = "true"; });
    await card.hover();
    expect(await cover.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await page.evaluate(() => { delete document.body.dataset.dragActive; });
    await page.mouse.move(1400, 2);
    await expect.poll(() => card.locator(".book-object").evaluate((el) => getComputedStyle(el).transform)).toBe("none");

    // Keyboard focus-visible indicator on primary control.
    await page.goto("/home");
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.keyboard.press("Tab");
    const outlineWidth = await page.evaluate(() =>
      document.activeElement ? parseFloat(getComputedStyle(document.activeElement).outlineWidth) : 0,
    );
    expect(outlineWidth).toBeGreaterThanOrEqual(2);

    // Save representative captures for Impeccable visual audit (Chromium only, gitignored).
    if (page.context().browser()?.browserType().name() === "chromium") {
      await page.screenshot({ path: `docs/testes/fase-11-movimento/home-${theme}-1440.png` });
      await page.goto("/library");
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      await page.locator(".book-card").first().hover();
      await page.waitForTimeout(220);
      await page.screenshot({ path: `docs/testes/fase-11-movimento/library-hover-${theme}-1440.png` });
      await page.mouse.move(1400, 2);
      await page.setViewportSize({ width: 800, height: 600 });
      await page.screenshot({ path: `docs/testes/fase-11-movimento/library-${theme}-800.png` });
    }
  });
}

test("@ui @c01 reduced motion removes transitions and transforms while keeping immediate feedback", async ({ page }) => {
  await mockUI(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library");
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  const card = page.locator(".book-card").first();
  const cover = card.locator(".book-object");
  await card.hover();
  expect(await cover.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  expect(await cover.evaluate((el) => el.getAnimations().length)).toBe(0);
  const durations = await card.evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(durations).toBe("0s");
});
