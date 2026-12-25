import { test, expect } from "@/tests/e2e/fixtures";
import { mockUI } from "@/tests/e2e/uiMock";
import { book } from "@/tests/fixtures/book";

const books = [2, 5, 1, 4, 3].map(n => ({
  ...book, id: `b${n}`, title: `O farol — volume ${n}`, updated_at: `2026-12-0${n} 10:00:00`,
}));

test("home orders the latest four works and restores focus by destination", async ({ page }) => {
  await mockUI(page, { books });
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto("/home");
  const primary = page.getByRole("link", { name: "Retomar meu livro" });
  const recent = page.getByRole("region", { name: "Outras obras recentes" });
  await expect(primary).toHaveAttribute("href", "/books/view?bookId=b5");
  await expect(recent.getByRole("heading", { level: 3 })).toHaveText(
    ["O farol — volume 4", "O farol — volume 3", "O farol — volume 2"],
  );
  await expect(page.getByRole("region", { name: "Metas de escrita" })).toHaveCount(0);
  for (const link of [primary, recent.getByRole("link", { name: "O farol — volume 3" }),
    recent.getByRole("link", { name: "Explorar biblioteca" })]) {
    await expect(link).toBeInViewport({ ratio: 1 });
    const href = await link.getAttribute("href");
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(href!);
    await page.goBack();
    await expect(link).toBeFocused();
  }
});

test("empty home offers one creation action without a placeholder book", async ({ page }) => {
  await mockUI(page, { empty: true });
  await page.goto("/home");
  const main = page.getByRole("main");
  const create = main.getByRole("link", { name: "Criar primeiro livro" });
  await expect(create).toBeVisible();
  await expect(main.locator('a[href="/books/new"]')).toHaveCount(1);
  await expect(main.locator(".book-object")).toHaveCount(0);
  await create.click();
  await expect(page).toHaveURL(/\/books\/new$/);
});

test("loading and retry restore the book action without an empty state", async ({ page }) => {
  await mockUI(page, { delay: 180, failBooks: 1 });
  await page.goto("/home");
  await expect(page.locator("main [aria-busy=true]").first()).toBeAttached();
  await expect(page.getByText("Criar primeiro livro")).toHaveCount(0);
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("link", { name: "Retomar meu livro" })).toBeFocused();
  await expect(page.getByRole("region", { name: "Outras obras recentes" })).toHaveCount(0);
});

test("home fits both menu widths with goals, including a goal already exceeded", async ({ page }) => {
  await mockUI(page, { books });
  await page.addInitScript(() => {
    const { __TAURI_INTERNALS__: api } = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown> };
    };
    const invoke = api.invoke;
    api.invoke = async (command, args) => command === "get_writing_goals_summary"
      ? { daily_word_goal: 500, today_words: 650, book_word_goal: 60000, book_total_words: 25800 }
      : invoke(command, args);
  });
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto("/home");
  const goals = page.getByRole("region", { name: "Metas de escrita" });
  await expect(goals).toContainText("650 de 500 palavras · 100%");
  await expect(goals).toContainText("25.800 de 60.000 palavras · 43%");
  for (const expanded of [false, true]) {
    if (expanded) await page.getByRole("button", { name: "Expandir menu" }).click();
    await expect(page.getByRole("link", { name: "Retomar meu livro" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "O farol — volume 2", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("Local por princípio. Seu, por inteiro.")).toBeInViewport({ ratio: 1 });
  }
});

test("long names and fallback authors fit a narrow home", async ({ page }) => {
  await mockUI(page, { books: books.map(item => ({ ...item, title: "Uma".repeat(40), author_name: "" })) });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/home");
  await expect(page.getByRole("region", { name: "Retomar seu livro" })).toContainText("Autor ·");
  expect(await page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
