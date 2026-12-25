import { test, expect } from "@/tests/e2e/fixtures";
import { book, chapter } from "@/tests/fixtures/book";

test("Days 8 & 9: codex narrative document editor with version history, diff and restore", async ({ page }) => {
  await page.goto(`/codex?bookId=${book.id}`);
  await page.getByRole("button", { name: "Nova ficha" }).click();
  await page.getByLabel("Nome").fill("Helena Vance");
  await page.getByRole("button", { name: "Criar ficha" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Helena Vance" })).toBeVisible();

  // Add a narrative document field and save sheet
  await page.getByRole("button", { name: "Novo campo" }).click();
  const fieldDialog = page.getByRole("dialog");
  await fieldDialog.getByLabel("Nome do campo").fill("Biografia completa");
  await fieldDialog.getByLabel("Tipo de campo").selectOption("document");
  await fieldDialog.getByRole("button", { name: "Adicionar campo" }).click();
  await page.getByRole("button", { name: "Salvar campos" }).click();
  await expect(page.getByRole("link", { name: "Abrir editor" })).toBeVisible();

  await page.getByRole("link", { name: "Abrir editor" }).click();
  await expect(page).toHaveURL(/\/codex\/editor\?/);
  const textbox = page.getByRole("textbox", { name: "Conteúdo do documento narrativo" });
  await expect(textbox).toBeVisible();
  await textbox.click();
  await page.keyboard.type("Primeiro capítulo da biografia de Helena.");
  await page.getByRole("button", { name: /Histórico/ }).click();
  await page.getByPlaceholder("Nota da versão (opcional)").fill("Rascunho v1");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Rascunho v1")).toBeVisible();

  await textbox.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Texto completamente reescrito.");
  await page.getByRole("button", { name: /Rascunho v1/ }).click();
  await expect(page.getByText(/Comparando Versão/)).toBeVisible();
  await page.getByRole("button", { name: "Restaurar versão" }).click();
  await page.getByRole("dialog", { name: /Restaurar versão #/ }).getByRole("button", { name: "Confirmar restauração" }).click();
  await expect(textbox).toContainText("Primeiro capítulo da biografia de Helena.");
});

test("Days 10, 11 & 12: plot board, manuscript appearances, Quick Peek, goals and timeline", async ({ page }) => {
  // Seed a character in the book's codex
  await page.goto(`/codex?bookId=${book.id}`);
  await page.getByRole("button", { name: "Nova ficha" }).click();
  await page.getByLabel("Nome").fill("Aragorn");
  await page.getByRole("button", { name: "Criar ficha" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Aragorn" })).toBeVisible();

  // Day 10: Plot board + link character POV
  await page.goto(`/books/view?bookId=${book.id}`);
  await page.getByRole("button", { name: "Quadro de Trama" }).click();
  await expect(page.getByLabel("Quadro de trama")).toBeVisible();
  await page.getByRole("button", { name: `Editar trama de ${chapter.title}` }).click();
  const plotDialog = page.getByRole("dialog");
  await plotDialog.getByLabel("Status").selectOption("revised");
  await plotDialog.getByLabel("Sinopse da cena").fill("A partida da estalagem.");
  await plotDialog.getByLabel("Personagem POV").selectOption({ label: "Aragorn" });
  await plotDialog.getByRole("button", { name: "Salvar trama" }).click();
  await expect(page.getByText("POV: Aragorn")).toBeVisible();

  // Day 10: Verify manuscript appearances on Codex sheet
  await page.goto(`/codex?bookId=${book.id}`);
  await page.getByRole("link", { name: /Aragorn/ }).click();
  await expect(page.getByRole("region", { name: "Aparições no manuscrito" })).toContainText(chapter.title);

  // Day 11: Quick Peek drawer in Chapter Editor
  await page.goto(`/books/editor?bookId=${book.id}&chapterId=${chapter.id}`);
  await page.getByRole("button", { name: "Códice", exact: true }).click();
  const quickPeek = page.getByRole("complementary", { name: "Consulta rápida do Códice" });
  await expect(quickPeek).toBeVisible();
  await quickPeek.getByRole("button", { name: /Aragorn/ }).click();
  await expect(quickPeek.getByRole("heading", { name: "Aragorn" })).toBeVisible();
  await quickPeek.getByRole("button", { name: "Vincular a este capítulo" }).click();
  await expect(quickPeek.getByRole("button", { name: "Vinculado a este capítulo" })).toBeVisible();

  // Day 12: Writing goals (daily + book) visible on /home and /books/editor
  await page.goto("/settings");
  await page.getByRole("button", { name: "Preferências" }).click();
  await page.getByLabel("Meta diária de palavras").fill("500");
  await page.getByRole("button", { name: "Salvar meta" }).click();
  await expect(page.getByText("Meta diária salva.")).toBeVisible();
  await page.goto("/home");
  await expect(page.getByRole("region", { name: "Metas de escrita" })).toContainText("500 palavras");

  // Day 12: Universe / Book Timeline
  await page.goto(`/codex/timeline?bookId=${book.id}`);
  await page.getByRole("button", { name: "Novo evento" }).click();
  const evDialog = page.getByRole("dialog");
  await evDialog.getByLabel("Título do evento").fill("Conselho de Elrond");
  await evDialog.getByLabel("Data ou Era ficcional").fill("TE 3018");
  await evDialog.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page.getByRole("heading", { name: "Conselho de Elrond" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Conselho de Elrond" })).toBeVisible();
});
