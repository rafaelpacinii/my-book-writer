import { seedUniverses } from "@/tests/e2e/universeFixtures";
import type { Page } from "@playwright/test";
import { test, expect } from "@/tests/e2e/fixtures";
import { mockUI } from "@/tests/e2e/uiMock";
import { book, chapter } from "@/tests/fixtures/book";

const route = "/books/view?bookId=" + book.id;
const cards = (page: Page) => page.locator("main [data-chapter-id]");
const ids = (page: Page) => cards(page).evaluateAll(items => items.map(item => item.getAttribute("data-chapter-id")));
const menu = (page: Page, index: number) => cards(page).nth(index).getByTitle("Opções do capítulo");
const board = (page: Page) => page.getByRole("button", { name: "Quadro de Trama" });

async function setup(page: Page, count = 3) {
  await page.goto("/library");
  await page.evaluate(({ chapter, count }) => {
    const items = Array.from({ length: count }, (_, position) => ({
      ...chapter, position, id: "c" + position, chapter_type: position ? "standard" : "prologue",
      title: position === 0 ? "Prólogo" : position === 59 ? "Continuação".repeat(30) : "Cena " + position,
    }));
    localStorage.setItem("my_book_writer_chapters", JSON.stringify(items));
  }, { chapter, count });
  await page.goto(route);
  await expect(cards(page)).toHaveCount(count);
}

test("keyboard, drag and reload preserve the confirmed editorial order", async ({ page }) => {
  await setup(page);
  await expect.poll(() => ids(page)).toEqual(["c0", "c1", "c2"]);
  await menu(page, 0).press("Enter");
  await expect(page.getByText("Mover para cima")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(menu(page, 0)).toBeFocused();
  await menu(page, 2).press("Enter");
  await expect(page.getByText("Mover para baixo")).toBeDisabled();
  await page.getByRole("button", { name: "Mover para cima" }).press("Enter");
  await expect(cards(page).nth(1).getByRole("link")).toBeFocused();
  await expect.poll(() => ids(page)).toEqual(["c0", "c2", "c1"]);
  const handle = (await page.getByRole("button", { name: "Arrastar Prólogo" }).boundingBox())!;
  const destination = (await cards(page).last().boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(destination.x + destination.width * 0.8, destination.y + destination.height * 0.8, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => ids(page)).toEqual(["c2", "c1", "c0"]);
  await page.reload();
  await expect.poll(() => ids(page)).toEqual(["c2", "c1", "c0"]);
  await expect(cards(page).first()).toContainText("01");
});

test("plot status preserves position and the editor and timeline return to the same book", async ({ page }) => {
  await setup(page);
  await board(page).click();
  const status = page.getByLabel("Status de Cena 1");
  await status.selectOption("revised");
  await expect(status).toBeFocused();
  await expect(page.getByRole("region", { name: "Revisado" })).toContainText("Capítulo 01");
  const link = page.getByRole("link", { name: "Cena 1" });
  await link.click();
  await expect(page).toHaveURL(/books\/editor.*chapterId=c1/);
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(status).toHaveValue("revised");
  await page.locator("main").getByRole("link", { name: "Linha do tempo" }).click();
  await expect(page).toHaveURL("/codex/timeline?bookId=" + book.id);
  await page.goBack();
  await expect(link).toBeFocused();
  await page.getByRole("button", { name: "Grade", exact: true }).click();
  await expect.poll(() => ids(page)).toEqual(["c0", "c1", "c2"]);
});

test("empty book, creation, rename and deletion with cancellation", async ({ page }) => {
  await setup(page, 0);
  const create = page.getByRole("button", { name: "Novo capítulo" });
  await create.click();
  await page.getByLabel("Título do capítulo").fill("Travessia");
  await page.getByText("Criar e escrever").click();
  await expect(page).toHaveURL(/books\/editor/);
  await page.goBack();
  await menu(page, 0).click();
  await page.getByText("Renomear", { exact: true }).click();
  await page.getByLabel("Título do capítulo").fill("Volta");
  await page.getByText("Salvar alteração").click();
  await expect(cards(page)).toContainText("Volta");
  for (const name of ["Cancelar", "Sim, excluir capítulo"]) {
    await menu(page, 0).click();
    await page.getByRole("button", { name: "Excluir capítulo", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name }).click();
  }
  await expect(create).toBeFocused();
  await expect(cards(page)).toHaveCount(0);
});

test("failed reorder reloads the manuscript and failed plot save retains the draft", async ({ page }) => {
  await mockUI(page);
  await page.addInitScript(({ chapter }) => {
    const api = (window as unknown as { __TAURI_INTERNALS__: {
      invoke: (cmd: string, args?: unknown) => Promise<unknown>;
    } }).__TAURI_INTERNALS__;
    const original = api.invoke;
    api.invoke = async (cmd, args) => {
      if (cmd === "list_chapters") return [chapter, { ...chapter, id: "other", title: "Outro", position: 1 }];
      if (["reorder_chapters", "update_chapter_plot_metadata"].includes(cmd)) throw new Error("Falha simulada");
      return original(cmd, args);
    };
  }, { chapter });
  await page.goto(route);
  await menu(page, 0).click();
  await page.getByText("Mover para baixo").click();
  await expect(page.getByText(/Não foi possível salvar a ordem/)).toBeVisible();
  await expect.poll(() => ids(page)).toEqual([chapter.id, "other"]);
  await board(page).click();
  await page.getByLabel("Editar trama de Outro").click();
  await page.getByLabel("Sinopse da cena").fill("A viagem");
  await page.getByText("Salvar trama").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Sinopse da cena")).toHaveValue("A viagem");
});

test("60 chapters and long titles fit the available width in both modes", async ({ page }) => {
  await setup(page, 60);
  await page.goto("/books/view?id=" + book.id);
  await expect(cards(page)).toHaveCount(60);
  for (const width of [800, 320, 1440, 2560]) {
    await page.setViewportSize({ width, height: width === 800 ? 600 : 900 });
    for (const button of [board(page), page.getByRole("button", { name: "Grade", exact: true })]) {
      await button.click();
      await expect(cards(page)).toHaveCount(60);
      await expect.poll(() => page.locator("main").evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    }
    if (width === 800) await expect(cards(page).nth(3)).toBeInViewport({ ratio: 1 });
  }
});

test("a shared universe keeps POV, location and appearance links scoped to the right volume", async ({ page }) => {
  await seedUniverses(page);
  const sheets: string[] = [];
  for (const [kind, name] of [["character", "Irene"], ["location", "Ilha"]]) {
    await page.goto("/codex?universeId=world&kind=" + kind);
    await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nome da ficha").fill(name);
    await dialog.getByRole("button", { name: "Criar ficha" }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    sheets.push(page.url());
  }
  await page.evaluate(chapter => {
    const chapters = [{ ...chapter, book_id: "v1" }, { ...chapter, book_id: "v2", id: "second" }];
    localStorage.setItem("my_book_writer_chapters", JSON.stringify(chapters));
  }, chapter);
  async function setLinks(volume: string, appears: boolean) {
    await page.goto("/books/view?bookId=" + volume);
    await board(page).click();
    await page.getByLabel("Editar trama de " + chapter.title).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Personagem POV").selectOption({ label: "Irene" });
    await dialog.getByLabel("Local da cena").selectOption({ label: "Ilha" });
    await dialog.getByRole("checkbox", { name: "Irene" }).setChecked(appears);
    await dialog.getByRole("button", { name: "Salvar trama" }).click();
    await expect(dialog).toBeHidden();
    await expect(cards(page)).toContainText("POV: Irene");
  }
  await setLinks("v1", true);
  await setLinks("v2", false);
  const region = page.getByRole("region", { name: "Aparições no manuscrito" });
  await page.goto(sheets[0]);
  await expect(region.getByRole("link", { name: /Volume 1.*Aparição/ })).toHaveAttribute("href", /bookId=v1&chapterId=chapter-test/);
  await expect(region.getByRole("link", { name: /Volume 2.*POV/ })).toHaveAttribute("href", /bookId=v2&chapterId=second/);
  await page.goto(sheets[1]);
  await expect(region.getByRole("link", { name: /Local/ })).toHaveCount(2);
  await setLinks("v1", false);
  await page.goto(sheets[0]);
  await expect(region.getByRole("link")).toHaveCount(2);
  await expect(region.getByRole("link", { name: /Aparição/ })).toHaveCount(0);
});

test("loading errors offer retry instead of presenting the book or board as empty", async ({ page }) => {
  await mockUI(page);
  await page.addInitScript(() => {
    const api = (window as unknown as { __TAURI_INTERNALS__: {
      invoke: (cmd: string, args?: unknown) => Promise<unknown>;
    } }).__TAURI_INTERNALS__;
    const original = api.invoke;
    const fail = new Set(["list_chapters", "list_book_plot_metadata"]);
    api.invoke = async (cmd, args) => {
      if (fail.delete(cmd)) throw new Error("Falha simulada");
      return original(cmd, args);
    };
  });
  await page.goto(route);
  const retry = page.getByRole("button", { name: "Tentar novamente" });
  await expect(page.getByText(/Não foi possível carregar o livro/)).toBeVisible();
  await retry.click();
  await board(page).click();
  await expect(page.getByText(/Não foi possível atualizar a trama/)).toBeVisible();
  await retry.click();
  await expect(cards(page)).toHaveCount(1);
});
