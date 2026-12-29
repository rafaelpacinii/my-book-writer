import type { Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { chapter } from "@/tests/fixtures/book";
import { editorURL } from "./pagedEditor";

const ACCENTED = "A manhã é úmida na enseada; o farol guarda a memória.";

async function seedLong(page: Page, count = 48) {
  const html = `<p>${ACCENTED}</p>`.repeat(count);
  await page.addInitScript(({ chapter, html }) => {
    if (localStorage.getItem("mbw-20-seeded")) return;
    localStorage.setItem("mbw-20-seeded", "1");
    localStorage.setItem("mbw_sidebar_collapsed", "true");
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([
      { ...chapter, content_json: JSON.stringify({ type: "doc", html }) },
      { ...chapter, id: "c2", title: "Segundo capítulo", position: 1 },
    ]));
    localStorage.setItem("mbw_editor_preferences", JSON.stringify({ autosaveEnabled: false }));
  }, { chapter, html });
}

test("20.1-20.2 left Codex and right tabbed panel coexist with stable width and keyboard tablist", async ({ page }) => {
  await seedLong(page, 6);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(editorURL);
  await expect(page.locator('[contenteditable="true"]')).toBeVisible();

  await page.locator("[data-codex-trigger]").click();
  const codex = page.locator("#contextual-codex-panel");
  const right = page.locator("#editor-right-panel");
  await expect(codex).toHaveAttribute("data-side-panel", "left");
  await expect(right).toHaveAttribute("data-side-panel", "right");
  await expect(codex).toHaveAttribute("data-panel-settled", "true");
  await expect(right).toHaveAttribute("data-panel-settled", "true");

  const widthChapters = Math.round((await right.boundingBox())!.width);
  const chaptersTab = page.getByRole("tab", { name: "Capítulos", exact: true });
  await chaptersTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Revisão/ })).toHaveAttribute("aria-selected", "true");
  expect(Math.round((await right.boundingBox())!.width)).toBe(widthChapters);
  await expect(codex).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Histórico/ })).toHaveAttribute("aria-selected", "true");
  expect(Math.round((await right.boundingBox())!.width)).toBe(widthChapters);
  await expect(codex).toBeVisible();

  await page.keyboard.press("Home");
  await expect(chaptersTab).toHaveAttribute("aria-selected", "true");
  expect(Math.round((await right.boundingBox())!.width)).toBe(widthChapters);
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: /Histórico/ })).toHaveAttribute("aria-selected", "true");

  // External toggle collapses active tab and rail reopens last view
  await page.getByRole("button", { name: "Fechar histórico de versões", exact: true }).click();
  await expect(right).toHaveCount(0);
  await expect(codex).toBeVisible();
  await page.getByRole("complementary", { name: "Painel direito recolhido" }).getByRole("button", { name: "Abrir histórico de versões", exact: true }).click();
  await expect(page.getByRole("tab", { name: /Histórico/ })).toHaveAttribute("aria-selected", "true");
});

test("20.2-20.5 drafts survive tab switches and failed chapter changes", async ({ page }) => {
  await seedLong(page, 4);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(editorURL);
  await page.getByRole("tab", { name: /Revisão/ }).click();
  await page.getByLabel("Novo comentário", { exact: true }).fill("Nota preservada entre abas");
  await page.getByRole("tab", { name: /Histórico/ }).click();
  await page.getByLabel("Rótulo da versão", { exact: true }).fill("Snapshot em preparo");
  await page.getByRole("tab", { name: "Capítulos", exact: true }).click();

  await page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "my_book_writer_chapters") throw new Error("Disco indisponível");
      orig.call(this, k, v);
    };
  });
  await page.locator('[contenteditable="true"]').fill("Texto alterado não salvo.");
  await page.locator("#editor-right-panel").getByText("Segundo capítulo", { exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`chapterId=${chapter.id}`));
  await page.getByRole("tab", { name: /Revisão/ }).click();
  await expect(page.getByLabel("Novo comentário", { exact: true })).toHaveValue("Nota preservada entre abas");
  await page.getByRole("tab", { name: /Histórico/ }).click();
  await expect(page.getByLabel("Rótulo da versão", { exact: true })).toHaveValue("Snapshot em preparo");
});

for (const paged of [false, true]) {
  test(`20.3 reverse selection in repeated accented paragraph 43 (paged=${paged})`, async ({ page }) => {
    await seedLong(page, 48);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(editorURL);
    if (paged) {
      await page.getByRole("button", { name: "Paginado", exact: true }).click();
      await expect(page.locator("[data-paged-flow]")).toBeVisible();
    }
    const editor = page.locator('[contenteditable="true"]');
    await expect(editor.locator("p")).toHaveCount(48);
    await editor.evaluate((el) => {
      const p = el.querySelectorAll("p")[42];
      p.scrollIntoView({ block: "center" });
      el.focus({ preventScroll: true });
      const text = p.firstChild!;
      getSelection()!.setBaseAndExtent(text, 15, text, 10);
    });
    await page.locator("[data-codex-trigger]").click();
    await expect(page.locator("#contextual-codex-panel")).toBeVisible();
    await page.getByRole("tab", { name: /Revisão/ }).click();
    await page.getByRole("tab", { name: "Capítulos", exact: true }).click();
    await page.getByRole("button", { name: "Fechar Códice" }).click();
    await expect(editor).toBeFocused();
    expect(await page.evaluate(() => {
      const sel = getSelection()!;
      return [sel.toString(), sel.anchorOffset, sel.focusOffset];
    })).toEqual(["úmida", 15, 10]);
    await page.keyboard.insertText("clara");
    await expect(editor.locator("p").nth(42)).toContainText("é clara na enseada");
    await expect(editor.locator("p").nth(41)).toHaveText(ACCENTED);
    await page.keyboard.press("Control+z");
    await expect(editor.locator("p").nth(42)).toHaveText(ACCENTED);
  });
}

test("20.1 left resize grows right, Escape cancels, and focus mode restores arrangement", async ({ page }) => {
  await seedLong(page, 4);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(editorURL);
  await page.getByRole("tab", { name: /Revisão/ }).click();
  await page.locator("[data-codex-trigger]").click();
  const codex = page.locator("#contextual-codex-panel");
  await expect(codex).toHaveAttribute("data-panel-settled", "true");
  const startWidth = Math.round((await codex.boundingBox())!.width);
  const sep = codex.getByRole("separator", { name: "Redimensionar painel do Códice" });
  const box = (await sep.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 28, box.y + box.height / 2, { steps: 3 });
  expect(Math.round((await codex.boundingBox())!.width)).toBeGreaterThan(startWidth);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(Math.round((await codex.boundingBox())!.width)).toBe(startWidth);

  await page.getByRole("button", { name: "Modo foco", exact: true }).click();
  await expect(page.locator("#editor-right-panel")).toHaveCount(0);
  await expect(codex).toBeVisible();
  await page.getByRole("button", { name: "Sair do foco", exact: true }).click();
  await expect(page.getByRole("tab", { name: /Revisão/ })).toHaveAttribute("aria-selected", "true");
});
