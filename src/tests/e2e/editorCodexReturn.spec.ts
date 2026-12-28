import { test, expect } from "./fixtures";
import { book, chapter } from "@/tests/fixtures/book";
import { editorURL } from "./pagedEditor";

for (const width of [800, 1440]) {
  for (const paged of [false, true]) {
    test(`Codex restores selection in repeated paragraphs at ${width}, paged=${paged}`, async ({ page }) => {
      const paragraph = "Já era manhã na outra margem. A água cobria as pedras.";
      const html = ("<p>" + paragraph + "</p>").repeat(96);
      await page.addInitScript(({ chapter, html }) => {
        const data = { ...chapter, content_json: JSON.stringify({ type: "doc", html }) };
        localStorage.setItem("my_book_writer_chapters", JSON.stringify([data]));
      }, { chapter, html });
      await page.goto("/codex?bookId=" + book.id);
      await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
      await page.getByLabel("Nome da ficha").fill("Irene");
      await page.getByRole("button", { name: "Criar ficha", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Irene" })).toBeVisible();

      await page.setViewportSize({ width, height: width === 800 ? 600 : 900 });
      await page.goto(editorURL);
      if (paged) {
        await page.getByRole("button", { name: "Paginado", exact: true }).click();
        await expect(page.locator("[data-paged-flow]")).toBeVisible();
      }
      const editor = page.locator('[contenteditable="true"]');
      const paragraphs = editor.locator("p");
      await expect(paragraphs).toHaveCount(96);
      await page.evaluate(() => document.fonts.ready);
      await editor.evaluate((element, backwards) => {
        const p = element.querySelectorAll("p")[42];
        p.scrollIntoView({ block: "center" });
        (element as HTMLElement).focus({ preventScroll: true });
        const text = p.firstChild!;
        getSelection()!.setBaseAndExtent(text, backwards ? 12 : 7, text, backwards ? 7 : 12);
      }, paged);
      if (paged) await expect(page.locator("#editor-page")).not.toHaveValue("1");
      const codexBtn = page.locator("[data-codex-trigger]");
      await codexBtn.click();
      const panel = page.locator("#contextual-codex-panel");
      const search = panel.getByRole("searchbox", { name: "Buscar no Códice" });
      await search.fill("Ire");
      await search.press("Control+Shift+r");
      await expect(panel).toBeVisible();
      await panel.getByRole("button", { name: /Irene/ }).click();
      await expect(panel.getByRole("button", { name: "Abrir ficha completa" })).toBeVisible();
      await page.setViewportSize(width === 800 ? { width: 1440, height: 900 } : { width: 800, height: 600 });
      await panel.getByRole("button", { name: "Fechar Códice" }).click();
      await expect(editor).toBeFocused();
      await expect.poll(() => page.evaluate(() => {
        const selection = getSelection()!;
        return [selection.toString(), selection.anchorOffset, selection.focusOffset];
      })).toEqual(["manhã", paged ? 12 : 7, paged ? 7 : 12]);
      await page.keyboard.insertText("tarde");
      await expect(paragraphs.nth(42)).toHaveText(paragraph.replace("manhã", "tarde"));
      await expect(paragraphs.nth(41)).toHaveText(paragraph);
      await page.keyboard.press("Control+z");
      await expect(paragraphs.nth(42)).toHaveText(paragraph);
      await expect(page).toHaveURL(editorURL);
    });
  }
}

test("focus mode preserves Codex consultation, layered Escape and selection return", async ({ page }) => {
  await page.goto("/codex?bookId=" + book.id);
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByLabel("Nome da ficha").fill("Irene");
  await page.getByRole("button", { name: "Criar ficha", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Irene" })).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(editorURL);
  const editor = page.locator('[contenteditable="true"]');
  await editor.fill("Palavra central do capítulo.");
  await editor.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const text = walker.nextNode()!;
    (el as HTMLElement).focus();
    getSelection()!.setBaseAndExtent(text, 8, text, 15);
  });
  await page.getByRole("button", { name: "Modo foco", exact: true }).click();
  await page.getByRole("button", { name: "Códice", exact: true }).click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByRole("searchbox", { name: "Buscar no Códice" }).fill("Irene");
  await panel.getByRole("button", { name: /Irene/ }).click();
  await expect(panel.getByRole("button", { name: "Abrir ficha completa" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel.getByRole("searchbox", { name: "Buscar no Códice" })).toHaveValue("Irene");
  await page.keyboard.press("Escape");
  await expect(panel.getByRole("searchbox", { name: "Buscar no Códice" })).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(editor).toBeFocused();
  expect(await page.evaluate(() => getSelection()!.toString())).toBe("central");
});

test("codex narrative document restores with confirmation, preserves safety copy and keeps non-color diff markers", async ({ page }) => {
  await page.goto(`/codex?bookId=${book.id}`);
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByLabel("Nome da ficha").fill("Helena Vance");
  await page.getByRole("button", { name: "Criar ficha", exact: true }).click();
  await page.getByRole("button", { name: "Novo campo" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Nome do campo").fill("Crônica");
  await dlg.getByLabel("Tipo de campo").selectOption("document");
  await dlg.getByRole("button", { name: "Adicionar campo" }).click();
  await page.getByRole("button", { name: "Salvar campos" }).click();
  await page.getByRole("link", { name: "Abrir editor" }).click();

  const textbox = page.getByRole("textbox", { name: "Conteúdo do documento narrativo" });
  await textbox.click();
  await page.keyboard.type("Versão inicial do relato.");
  await page.getByRole("button", { name: /Histórico/ }).click();
  await page.getByPlaceholder("Nota da versão (opcional)").fill("Marco 1");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Marco 1")).toBeVisible();

  await textbox.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Segunda redação revisada.");
  await page.getByRole("button", { name: /Marco 1/ }).click();
  await expect(page.locator("ins").first()).toContainText("Adicionado:");
  await expect(page.locator("del").first()).toContainText("Removido:");
  await page.getByRole("button", { name: "Restaurar versão" }).click();
  const confirm = page.getByRole("dialog", { name: /Restaurar versão #/ });
  await expect(confirm).toContainText("cópia de segurança");
  await confirm.getByRole("button", { name: "Confirmar restauração" }).click();
  await expect(textbox).toContainText("Versão inicial do relato.");
  await expect(page.getByRole("complementary", { name: "Histórico do documento" })).toContainText(/Antes de restaurar/);
});

test("the full Codex returns to the same chapter and scroll position", async ({ page }) => {
  await page.addInitScript(({ chapter }) => {
    const html = "<p>O barco atravessou a enseada.</p>".repeat(90);
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([
      { ...chapter, content_json: JSON.stringify({ type: "doc", html }) },
    ]));
  }, { chapter });
  await page.goto(editorURL);
  const paper = page.getByRole("region", { name: "Área de escrita" });
  await expect(paper.locator('[contenteditable="true"] p')).toHaveCount(90);
  await page.locator("[data-codex-trigger]").click();
  await paper.evaluate(pane => { pane.scrollTop = 480; });
  await expect.poll(() => paper.evaluate(pane => pane.scrollTop)).toBe(480);
  await page.locator("#contextual-codex-panel").getByRole("button", { name: "Abrir coleção" }).click();
  await expect(page.getByRole("heading", { name: "Visão geral", level: 2 })).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao capítulo" }).click();
  await expect(page).toHaveURL(new RegExp("chapterId=" + chapter.id));
  await expect.poll(() => paper.evaluate(pane => pane.scrollTop)).toBe(480);
});
