import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { book } from "@/tests/fixtures/book";
import type { Book } from "@/types/book";

const secondBook: Book = {
  ...book,
  id: "book-two",
  title: "Caderno da Serra",
  author_name: "Mateus Ribeiro",
  position: 1,
};

test("9.1 offline onboarding validates, focuses invalid field, handles failure and reopens directly in /home", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("mbw_onboarding_completed");
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continuar offline", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuar offline", exact: true }).click();
  await page.getByRole("button", { name: "Começar a escrever", exact: true }).click();
  const input = page.getByLabel("Nome ou pseudônimo de autor");
  await expect(input).toBeFocused();
  await expect(page.getByText("Informe seu nome ou pseudônimo de autor.")).toBeVisible();

  await input.fill("Helena Duarte");
  await page.getByRole("button", { name: "Começar a escrever", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/home$/);
});

test("9.2 new book focuses invalid title, auto-expands invalid layout and updates summary", async ({ page }) => {
  await page.goto("/books/new");
  await page.getByRole("button", { name: "Criar livro", exact: true }).click();
  const titleInput = page.getByLabel("Título do livro", { exact: true });
  await expect(titleInput).toBeFocused();
  await expect(page.getByText("O título do livro é obrigatório.")).toBeVisible();

  await titleInput.fill("Crônicas de Aurora");
  await page.getByRole("button", { name: /Diagramação/ }).click();
  await page.getByLabel("Tamanho da fonte (pt)").fill("32");
  await page.getByLabel("Entrelinha").fill("2.8");
  await page.getByLabel("Margens padrão (cm)").fill("6");
  await page.getByRole("button", { name: /Diagramação/ }).click();
  await page.getByRole("button", { name: "Criar livro", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("pouco espaço");
  await expect(page.getByLabel("Tamanho da fonte (pt)")).toBeFocused();
});

test("9.3 book settings isolates two books independently and shows pending changes", async ({ page }) => {
  await page.addInitScript((books) => {
    localStorage.setItem("my_book_writer_books", JSON.stringify(books));
  }, [book, secondBook]);

  await page.goto(`/books/settings?bookId=${book.id}`);
  await page.getByLabel("Título do livro", { exact: true }).fill("Crônicas de Aurora");
  await page.getByLabel("Autor", { exact: true }).fill("Helena Pseudônimo");
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
  await page.getByLabel("Meta de palavras do livro").fill("45000");
  await page.getByRole("button", { name: "Atualizar meta", exact: true }).click();
  await expect(page.getByText("Meta do livro salva.")).toBeVisible();

  await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await expect(page).toHaveURL(`/books/view?bookId=${book.id}`);

  await page.goto(`/books/settings?bookId=${secondBook.id}`);
  await expect(page.getByLabel("Título do livro", { exact: true })).toHaveValue("Caderno da Serra");
  await expect(page.getByLabel("Autor", { exact: true })).toHaveValue("Mateus Ribeiro");
  await expect(page.getByLabel("Meta de palavras do livro")).toHaveValue("0");
});

test("9.4 app settings distinguishes device vs profile scopes, restores shortcuts and guards restore modal", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByText("Banco local · este dispositivo")).toBeVisible();
  await page.getByRole("button", { name: "Restaurar backup", exact: true }).click();
  const restoreDialog = page.getByRole("dialog", { name: "Restaurar backup dos seus livros" });
  await expect(restoreDialog).toContainText("cópia de segurança de emergência");
  await restoreDialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(restoreDialog).toHaveCount(0);

  await page.getByRole("button", { name: "Preferências", exact: true }).click();
  await expect(page.getByText("Este perfil · salva ao confirmar")).toBeVisible();
  await expect(page.getByText("Alcance das preferências")).toBeVisible();
  await page.getByLabel("Meta diária de palavras").fill("1200");
  await page.getByRole("button", { name: "Salvar meta", exact: true }).click();
  await expect(page.getByText("Meta diária salva.")).toBeVisible();

  await page.getByRole("button", { name: "Atalhos", exact: true }).click();
  await page.getByRole("button", { name: "Restaurar padrões", exact: true }).click();
  await expect(page.getByText("Atalhos restaurados para o padrão.")).toBeVisible();
});

test("9.5 & 9.6 front matter warns on copyright dependency and export/preview preserve bookId and accessibility", async ({ page }) => {
  await page.goto(`/books/front-matter?bookId=${book.id}`);
  await page.getByRole("tab", { name: "Folha de rosto", exact: true }).click();
  await page.getByLabel("Incluir Folha de Rosto (Frontispício)").uncheck();
  await expect(page.getByText("Requer Folha de rosto")).toBeVisible();
  await page.getByRole("tab", { name: "Copyright e créditos", exact: true }).click();
  await expect(page.getByText(/verso da Folha de rosto/)).toBeVisible();

  await page.goto(`/books/export?bookId=${book.id}`);
  await expect(page.getByText("Apenas esta saída")).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar para a obra", exact: true })).toHaveAttribute("href", `/books/view?bookId=${book.id}`);

  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => localStorage.setItem("mbw-theme-preference", t), theme);
    for (const [width, height] of [[800, 600], [1440, 900]] as const) {
      await page.setViewportSize({ width, height });
      for (const route of ["/books/new", `/books/settings?bookId=${book.id}`, "/settings", `/books/front-matter?bookId=${book.id}`, `/books/export?bookId=${book.id}`]) {
        await page.goto(route);
        await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        expect(axe.violations, `${route} ${theme} ${width}x${height}`).toEqual([]);
      }
    }
  }
});
