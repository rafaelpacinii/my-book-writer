import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { book, chapter } from "@/tests/fixtures/book";
import { seedUniverses } from "@/tests/e2e/universeFixtures";
import { mockExportDesktop } from "@/tests/e2e/exportDesktop";

test("J1: first open offline -> profile -> first book -> chapter -> reopen lands on /home with resume", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("j1-cleared")) {
      localStorage.clear();
      sessionStorage.setItem("j1-cleared", "1");
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Continuar offline", exact: true }).click();
  await page.getByLabel("Nome ou pseudônimo de autor").fill("Helena Duarte");
  await page.getByRole("button", { name: "Começar a escrever", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.getByRole("link", { name: "Criar primeiro livro", exact: true }).click();
  await page.getByLabel("Título do livro", { exact: true }).fill("Crônicas de Aurora");
  await page.getByRole("button", { name: "Criar livro", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
  await page.getByRole("link", { name: "Retomar meu livro", exact: true }).click();
  await expect(page).toHaveURL(/\/books\/view\?bookId=/);
  await page.getByRole("button", { name: "Novo capítulo", exact: true }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Título do capítulo").fill("Prólogo da Neblina");
  await dlg.getByRole("button", { name: "Criar e escrever", exact: true }).click();
  await expect(page).toHaveURL(/\/books\/editor\?/);
  await expect(page.getByPlaceholder("Título do capítulo...")).toHaveValue("Prólogo da Neblina");

  await page.goto("/");
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { name: "Crônicas de Aurora" })).toBeVisible();
});

test("J2 & legacy ?id= crumb: library search/list -> book detail -> reorder chapters -> return keeps state", async ({ page }) => {
  const ch2 = { ...chapter, id: "ch-2", title: "Segundo capítulo", position: 1 };
  await page.addInitScript(({ book, chapters }) => {
    if (!sessionStorage.getItem("j2-seeded")) {
      localStorage.setItem("my_book_writer_books", JSON.stringify([book]));
      localStorage.setItem("my_book_writer_chapters", JSON.stringify(chapters));
      sessionStorage.setItem("j2-seeded", "1");
    }
  }, { book, chapters: [chapter, ch2] });

  await page.goto(`/books/view?id=${book.id}`);
  await expect(page.getByRole("navigation", { name: "Caminho contextual" })).toContainText(book.title);

  await page.goto("/library");
  await page.getByRole("button", { name: "Visualizar em lista", exact: true }).click();
  await page.getByLabel("Buscar por título ou autor").fill("Livro de teste");
  await page.locator("main").getByRole("link", { name: book.title, exact: true }).click();
  await expect(page).toHaveURL(`/books/view?bookId=${book.id}`);
  const cards = page.locator("main [data-chapter-id]");
  await cards.nth(1).getByTitle("Opções do capítulo").click();
  await page.getByRole("button", { name: "Mover para cima", exact: true }).click();
  await expect(cards.first()).toContainText(ch2.title);
  await page.reload();
  await expect(cards.first()).toContainText(ch2.title);

  await page.goBack();
  await expect(page).toHaveURL(/\/library/);
  await expect(page.getByRole("button", { name: "Visualizar em lista", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("J3, J4 & J5: plot POV/location -> codex appearances -> independent drafts -> gallery primary -> template", async ({ page }) => {
  await seedUniverses(page);
  const bookInWorld = { ...book, id: "aurora-b1", universe_id: "world", title: "Vento Norte" };
  const chInWorld = { ...chapter, id: "aurora-c1", book_id: "aurora-b1", title: "A Chegada" };
  await page.addInitScript(({ b, c }) => {
    localStorage.setItem("my_book_writer_books", JSON.stringify([b]));
    localStorage.setItem("my_book_writer_chapters", JSON.stringify([c]));
  }, { b: bookInWorld, c: chInWorld });

  await page.goto("/codex?universeId=world");
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Nome da ficha").fill("Ayla");
  await page.getByRole("dialog").getByRole("button", { name: "Criar ficha", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ayla" })).toBeVisible();

  await page.getByRole("textbox", { name: "Nome de nascimento", exact: true }).fill("Ayla Vilar");
  await page.getByRole("button", { name: "Editar identidade", exact: true }).click();
  await page.getByLabel("Status", { exact: true }).fill("Em missão");
  await page.getByRole("button", { name: "Fechar painel" }).click();
  await page.getByRole("button", { name: "Salvar campos", exact: true }).click();
  await expect(page.getByRole("button", { name: /Identidade não salva/ })).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao Códice", exact: true }).click();
  await page.getByRole("dialog", { name: "Descartar alterações?" }).getByRole("button", { name: "Continuar editando" }).click();
  await page.getByRole("button", { name: /Identidade não salva/ }).click();
  await page.getByRole("button", { name: "Salvar identidade", exact: true }).click();
  await expect(page.getByRole("button", { name: /Identidade não salva/ })).toHaveCount(0);

  await page.getByRole("region", { name: "Resumo da galeria" }).getByRole("button", { name: "Adicionar" }).first().click();
  await page.getByRole("region", { name: "Galeria da ficha" }).getByLabel("Selecionar imagens da ficha").setInputFiles("public/icon-192.png");
  await expect(page.getByRole("region", { name: "Galeria da ficha" }).getByRole("button", { name: /^Ver imagem / })).toHaveCount(1);
  await page.getByRole("button", { name: "Fechar painel" }).click();

  await page.getByRole("button", { name: "Opções da ficha", exact: true }).click();
  await page.getByRole("button", { name: "Salvar como modelo", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Nome do modelo").fill("Modelo Protagonista");
  await page.getByRole("dialog").getByRole("button", { name: "Salvar modelo" }).click();

  await page.goto("/books/view?bookId=aurora-b1");
  await page.getByRole("button", { name: "Quadro de Trama" }).click();
  await page.getByRole("button", { name: "Editar trama de A Chegada" }).click();
  await page.getByRole("dialog").getByLabel("Personagem POV").selectOption({ label: "Ayla" });
  await page.getByRole("dialog").getByRole("button", { name: "Salvar trama" }).click();
  await page.goto("/codex?universeId=world");
  await page.getByRole("link", { name: "Ver ficha de Ayla", exact: true }).click();
  await expect(page.getByRole("region", { name: "Aparições no manuscrito" })).toContainText("A Chegada");
});

test("J8a & J9: book settings -> front matter -> preview -> backup modal and full WCAG 2.1 AA audit", async ({ page }) => {
  await page.goto(`/books/settings?bookId=${book.id}`);
  await page.getByLabel("Autor", { exact: true }).fill("Helena Integrada");
  await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await expect(page).toHaveURL(`/books/view?bookId=${book.id}`);

  await page.goto(`/books/front-matter?bookId=${book.id}`);
  await page.getByRole("tab", { name: "Folha de rosto", exact: true }).click();
  await page.getByLabel("Subtítulo da obra (opcional)").fill("Edição Integrada");
  await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await expect(page).toHaveURL(`/books/view?bookId=${book.id}`);

  await page.goto(`/books/preview?bookId=${book.id}`);
  await expect(page.getByText("Livro completo · somente leitura")).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "Restaurar backup", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Restaurar backup dos seus livros" })).toContainText("cópia de segurança de emergência");
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar", exact: true }).click();

  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => localStorage.setItem("mbw-theme-preference", t), theme);
    for (const [width, height] of [[800, 600], [1440, 900], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      for (const route of ["/home", "/library", `/books/view?bookId=${book.id}`, "/codex", "/settings"]) {
        await page.goto(route);
        await expect(page.locator("main")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        expect(axe.violations, `${route} ${theme} ${width}x${height}`).toEqual([]);
      }
    }
  }
});

test("J8b: export isolates missing Chromium to PDF while keeping EPUB and DOCX available", async ({ page }) => {
  await mockExportDesktop(page, "missing-chromium");
  await page.goto(`/books/export?bookId=${book.id}`);
  await expect(page.getByRole("button", { name: "Exportar PDF" })).toBeDisabled();
  await page.getByRole("tab", { name: "EPUB", exact: true }).click();
  await expect(page.getByRole("button", { name: "Exportar EPUB" })).toBeEnabled();
  await page.getByRole("tab", { name: "DOCX", exact: true }).click();
  await expect(page.getByRole("button", { name: "Exportar DOCX" })).toBeEnabled();
});
