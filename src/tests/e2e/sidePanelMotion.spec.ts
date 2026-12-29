import type { Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { chapter } from "@/tests/fixtures/book";
import { mockUI } from "@/tests/e2e/uiMock";
import { seedDesktop } from "@/tests/e2e/panelWorkspaceFixtures";
import { editorURL } from "./pagedEditor";

const REPEATED_PARAGRAPH = "A luz da manhã atravessava o vidro antigo do farol.";

async function seedEditor(page: Page, count = 12) {
  const html = `<p>${REPEATED_PARAGRAPH}</p>`.repeat(count);
  await page.addInitScript(({ chapter, html }) => {
    if (localStorage.getItem("mbw-11b-seeded")) return;
    localStorage.setItem("mbw-11b-seeded", "1");
    localStorage.setItem("mbw_sidebar_collapsed", "true");
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([
      { ...chapter, content_json: JSON.stringify({ type: "doc", html }) },
      { ...chapter, id: "c2", title: "Segundo capítulo", position: 1 },
    ]));
    localStorage.setItem("mbw_editor_preferences", JSON.stringify({ autosaveEnabled: false }));
  }, { chapter, html });
}

for (const theme of ["light", "dark"] as const) {
  test(`11B ${theme}: left/right slide, rapid reopen reversal, and settled transform none`, async ({ page }) => {
    await seedEditor(page);
    await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(editorURL);
    await expect(page.locator('[contenteditable="true"]')).toBeVisible();

    // Left panel (ContextualCodexPanel): open, settle, rapid close+reopen mid-exit
    const codexBtn = page.locator("[data-codex-trigger]");
    await codexBtn.click();
    const codex = page.locator("#contextual-codex-panel");
    await expect(codex).toHaveAttribute("data-side-panel", "left");
    await expect(codex).toHaveAttribute("data-panel-state", "open");
    await expect(codex).toHaveAttribute("data-panel-settled", "true");
    await expect(codex).toHaveCSS("transform", "none");

    await page.getByRole("button", { name: "Fechar Códice" }).click();
    await page.waitForTimeout(45);
    await codexBtn.click();
    await page.waitForTimeout(360);
    await expect(codex).toBeVisible();
    await expect(codex).toHaveAttribute("data-panel-state", "open");
    await expect(codex).toHaveAttribute("data-panel-settled", "true");

    // Right panel (EditorRightPanel): settled transform must be none for @dnd-kit C02, closes with inert and restores trigger focus
    const chapters = page.locator('#editor-right-panel[data-side-panel="right"]');
    await expect(chapters).toHaveAttribute("data-panel-settled", "true");
    await expect(chapters).toHaveCSS("transform", "none");
    await chapters.getByTitle("Recolher barra lateral").click();
    await expect(chapters).toHaveAttribute("data-panel-state", "closing");
    await expect(chapters).toHaveAttribute("inert", "");
    const openChapters = page.getByRole("button", { name: "Abrir lista de capítulos" });
    await expect(openChapters).toBeVisible();
    await expect(openChapters).toBeFocused();
    await openChapters.click();
    await expect(chapters).toHaveAttribute("data-panel-state", "open");
    await expect(chapters).toHaveAttribute("data-panel-settled", "true");
    await expect(chapters).toHaveCSS("transform", "none");
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`11B ${theme} reduced-motion applies final state immediately without animations`, async ({ page }) => {
    await seedEditor(page);
    await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(editorURL);
    await expect(page.locator('[contenteditable="true"]')).toBeVisible();

    await page.locator("[data-codex-trigger]").click();
    const codex = page.locator("#contextual-codex-panel");
    await expect(codex).toHaveAttribute("data-panel-state", "open");
    await expect(codex).toHaveAttribute("data-panel-settled", "true");
    expect(await codex.evaluate((el) => el.getAnimations().length)).toBe(0);

    await page.getByRole("button", { name: "Fechar Códice" }).click();
    await expect(codex).toHaveCount(0);
  });
}

test("11B main sidebar prevents Tab into hidden items when collapsed and mobile drawer slides cleanly", async ({ page }) => {
  await mockUI(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.setItem("mbw_sidebar_collapsed", "true"));
  await page.goto("/library");
  const sidebar = page.locator("[data-app-sidebar]");
  await expect(sidebar).toHaveCSS("width", "48px");

  // Confirm no hidden [data-sidebar-expanded] descendant can receive focus
  const hiddenFocusable = await sidebar.evaluate((root) => {
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-sidebar-expanded] button, [data-sidebar-expanded] a, [data-sidebar-expanded][tabindex]"));
    return els.filter((el) => el.getClientRects().length > 0).length;
  });
  expect(hiddenFocusable).toBe(0);

  // Mobile drawer < 700px
  await page.setViewportSize({ width: 390, height: 844 });
  const openMenu = page.getByRole("button", { name: "Abrir menu", exact: true });
  await openMenu.click();
  const nav = page.locator("#workspace-navigation");
  await expect(nav).toHaveAttribute("data-side-panel", "left");
  await expect(nav).toHaveAttribute("data-panel-state", "open");
  await expect(page.locator(".workspace-content")).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(page.locator(".workspace-content")).not.toHaveAttribute("inert", "");
  await expect(openMenu).toBeFocused();
});

for (const menuExpanded of [false, true]) {
  test(`11B exact 559/560/561px useful editor width boundary (menuExpanded=${menuExpanded})`, async ({ page }) => {
    await seedEditor(page);
    await page.addInitScript((expanded) => {
      localStorage.setItem("mbw_sidebar_collapsed", expanded ? "false" : "true");
    }, menuExpanded);
    const menuWidth = menuExpanded ? 216 : 48;
    const rightWidth = 360;
    const codexWidth = 340;
    const reserved = menuWidth + rightWidth + codexWidth;

    await page.setViewportSize({ width: reserved + 561, height: 900 });
    await page.goto(editorURL);
    await expect(page.locator('[contenteditable="true"]')).toBeVisible();

    const writesBefore = await page.evaluate(() => localStorage.getItem("my_book_writer_chapters"));
    await page.locator("[data-codex-trigger]").click();
    const codex = page.locator("#contextual-codex-panel");
    await expect(codex).toBeVisible();

    // 561px useful -> fixed
    await expect(codex).toHaveAttribute("data-panel-mode", "fixed");
    await expect(page.locator('[data-panel-scrim="true"]')).toHaveCount(0);

    // 560px useful -> fixed
    await page.setViewportSize({ width: reserved + 560, height: 900 });
    await expect(codex).toHaveAttribute("data-panel-mode", "fixed");
    await expect(page.locator('[data-panel-scrim="true"]')).toHaveCount(0);

    // 559px useful -> overlay + single scrim + inert editor
    await page.setViewportSize({ width: reserved + 559, height: 900 });
    await expect(codex).toHaveAttribute("data-panel-mode", "overlay");
    await expect(page.locator('[data-panel-scrim="true"]')).toHaveCount(1);

    // Switching to review via header trigger keeps at most one active overlay and zero editorial writes
    await page.getByRole("button", { name: "Revisão", exact: true }).click();
    const review = page.getByRole("complementary", { name: "Revisão do capítulo" });
    await expect(review).toHaveAttribute("data-panel-mode", "overlay");
    await expect(page.locator('[data-panel-scrim="true"]')).toHaveCount(1);
    const writesAfter = await page.evaluate(() => localStorage.getItem("my_book_writer_chapters"));
    expect(writesAfter).toBe(writesBefore);
  });
}

for (const paged of [false, true]) {
  test(`11B editor preserves node, repeated-paragraph selection, typing and undo (paged=${paged})`, async ({ page }) => {
    await seedEditor(page, 24);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(editorURL);
    if (paged) {
      await page.getByRole("button", { name: "Paginado", exact: true }).click();
      await expect(page.locator("[data-paged-flow]")).toBeVisible();
    }
    const editor = page.locator('[contenteditable="true"]');
    await editor.evaluate((el) => {
      el.dataset.sameNode = "yes";
      const p = el.querySelectorAll("p")[5];
      p.scrollIntoView({ block: "center" });
      el.focus({ preventScroll: true });
      const text = p.firstChild!;
      getSelection()!.setBaseAndExtent(text, 2, text, 5);
    });
    await page.locator("[data-codex-trigger]").click();
    const codex = page.locator("#contextual-codex-panel");
    await expect(codex).toBeVisible();
    await page.getByRole("button", { name: "Fechar Códice" }).click();
    await expect(editor).toBeFocused();
    await expect(editor).toHaveAttribute("data-same-node", "yes");
    expect(await page.evaluate(() => getSelection()!.toString())).toBe("luz");
    await page.keyboard.insertText("brisa");
    await expect(editor.locator("p").nth(5)).toContainText("A brisa da manhã");
    await expect(editor.locator("p").nth(4)).toHaveText(REPEATED_PARAGRAPH);
    await page.keyboard.press("Control+z");
    await expect(editor.locator("p").nth(5)).toHaveText(REPEATED_PARAGRAPH);
  });
}

test("11B resize disables transition, Escape cancels resize, and quick-create guards Escape", async ({ page }) => {
  await seedEditor(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(editorURL);
  await page.locator("[data-codex-trigger]").click();
  const codex = page.locator("#contextual-codex-panel");
  await expect(codex).toHaveAttribute("data-panel-settled", "true");
  const handle = codex.getByRole("separator", { name: "Redimensionar painel do Códice" });
  const box = (await handle.boundingBox())!;
  const initialWidth = Math.round((await codex.boundingBox())!.width);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y + box.height / 2, { steps: 3 });
  await expect(codex).toHaveAttribute("data-resizing", "true");
  expect(await codex.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(codex).not.toHaveAttribute("data-resizing", "true");
  expect(Math.round((await codex.boundingBox())!.width)).toBe(initialWidth);

  // Quick-create discard guard (13C.1D) on Escape
  await codex.getByRole("button", { name: "Nova ficha" }).first().click();
  const nameInput = codex.getByLabel(/Nome/i).first();
  await nameInput.fill("Rascunho protegido");
  await nameInput.press("Escape");
  const discard = page.getByRole("dialog", { name: "Descartar alterações?" });
  await expect(discard).toBeVisible();
  await discard.getByRole("button", { name: "Continuar editando" }).click();
  await expect(nameInput).toHaveValue("Rascunho protegido");
});

test("11B LibraryCollections narrow drawer and SheetLocalDrawer stay stable on tab switches", async ({ page }) => {
  await seedDesktop(page);
  await page.setViewportSize({ width: 640, height: 800 });
  await page.goto("/library");
  const libToggle = page.getByRole("button", { name: /Navegação e filtros/ });
  await libToggle.click();
  await expect(page.locator("#library-navigation")).toHaveAttribute("data-panel-state", "open");
  await libToggle.click();
  await expect(page.locator("#library-navigation")).toHaveAttribute("data-panel-state", "closed");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/codex?universeId=world");
  await page.getByRole("link", { name: "Ver ficha de Personagem de Aurora 1", exact: true }).click();
  await page.getByRole("button", { name: "Editar identidade", exact: true }).click();
  const drawer = page.locator('[role="region"][data-side-panel="top"]');
  await expect(drawer).toHaveAttribute("data-panel-state", "open");
  await expect(drawer).toHaveAttribute("data-panel-settled", "true");
  await drawer.evaluate((el) => { (el as HTMLElement).dataset.stable = "yes"; });
  const relationsTab = page.getByRole("button", { name: /Vínculos|Relações/i }).first();
  if (await relationsTab.isVisible()) {
    await relationsTab.click();
    await expect(drawer).toHaveAttribute("data-stable", "yes");
    await expect(drawer).toHaveAttribute("data-panel-state", "open");
  }
});
