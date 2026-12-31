import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { seedUniverses, world } from "@/tests/e2e/universeFixtures";
import { createCompleteSheet, fillRequiredDraftFields } from "@/tests/e2e/codexSheetFactory";


test("empty universe can be created from Codex Overview and receives its first sheet", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("my_book_writer_books", "[]"));
  await page.goto("/codex?view=overview");
  await page.getByRole("button", { name: "Criar universo", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Novo universo" });
  await dialog.getByLabel("Nome do universo").fill("Arquipélago de Vidro");
  await dialog.getByRole("button", { name: "Criar universo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Trocar universo ou livro" })).toContainText("Arquipélago de Vidro");
  await createCompleteSheet(page, { name: "Capitã Lívia" });
});

test("Todos aggregates legacy and custom types with accent-normalized search and favorites", async ({ page }) => {
  await seedUniverses(page);
  await page.goto(`/codex?universeId=${world.id}&view=templates`);
  await page.getByRole("button", { name: "Tipos de ficha", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tipos de ficha" })).toBeVisible();
  await page.getByRole("button", { name: "Novo tipo", exact: true }).click();
  const typeDialog = page.getByRole("dialog", { name: "Novo tipo de ficha" });
  await typeDialog.getByLabel("Nome (singular)").fill("Facção");
  await typeDialog.getByLabel("Nome (plural)").fill("Facções");
  await typeDialog.getByRole("button", { name: "Salvar tipo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Facção", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Enciclopédia", exact: true }).click();
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await expect(page).toHaveURL(/\/codex\/new\?/);
  await page.getByLabel("Tipo de ficha").selectOption({ label: "Facção · Personalizado" });
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByLabel("Nome da ficha").fill("Ordem do Farol");
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await fillRequiredDraftFields(page);
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Concluir ficha", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ordem do Farol" })).toBeVisible();

  await page.getByRole("link", { name: "Voltar ao Códice", exact: true }).click();
  await expect(page.getByRole("tab", { name: /Todos/ })).toHaveAttribute("aria-selected", "true");
  await page.getByLabel("Buscar fichas").fill("farol");
  await expect(page.getByRole("heading", { name: "Ordem do Farol" })).toBeVisible();
  await page.getByRole("button", { name: "Favoritar Ordem do Farol" }).click();
  await page.getByLabel("Buscar fichas").fill("");
  await page.getByRole("button", { name: "Favoritos", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Suas fichas (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ordem do Farol" })).toBeVisible();

  // Removing a custom type in use requires remapping.
  await page.getByRole("button", { name: "Personalização", exact: true }).click();
  await page.getByRole("button", { name: "Tipos de ficha", exact: true }).click();
  await page.getByRole("button", { name: "Remover Facção", exact: true }).click();
  const delDialog = page.getByRole("dialog", { name: "Remover tipo “Facção”" });
  await expect(delDialog).toContainText("1 ficha vinculada");
  await delDialog.getByLabel("Remapear fichas para").selectOption({ label: "Organização" });
  await delDialog.getByRole("button", { name: "Remover tipo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Facção", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Enciclopédia", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ordem do Farol" })).toBeVisible();
});

for (const [path, scope] of [
  ["/books/view", "bookId=v1"],
  ["/library", "universeId=world"],
  ["/library", "seriesId=saga"],
  ["/library", "seriesId=independent"],
]) {
  test(`abre o Códice no projeto e retorna a ${scope}`, async ({ page }) => {
    await seedUniverses(page);
    await page.goto(path + "?" + scope);
    await page.getByRole("navigation", { name: "Navegação principal" }).locator("[data-codex-trigger]").click();
    await page.getByRole("button", { name: "Expandir Códice", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Códice", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Visão geral", exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(scope));
    await expect(page.getByRole("button", { name: "Nova ficha" })).toBeEnabled();
    const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(audit.violations.map(v => v.id)).toEqual([]);
    await page.getByRole("button", { name: "Linha do tempo" }).click();
    await expect(page).toHaveURL(new RegExp(scope));
    await page.getByRole("link", { name: "Voltar ao projeto", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(path + "\\?" + scope));
  });
}

test("revisar e cancelar antes de reunir o Códice de uma série sem volumes", async ({ page }) => {
  await seedUniverses(page);
  await page.goto("/codex?seriesId=independent&view=templates");
  await page.getByRole("button", { name: "Usar modelo" }).click();
  await expect(page).toHaveURL(/\/codex\/new\?/);
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByLabel("Nome da ficha").fill("Navegante");
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await fillRequiredDraftFields(page);
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Próximo", exact: true }).click();
  await page.getByRole("button", { name: "Concluir ficha", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Navegante", level: 1 })).toBeVisible();
  await page.goto("/library");
  await page.getByLabel("Ações de Série independente").click();
  await page.getByRole("button", { name: "Mover série" }).click();
  const move = page.getByRole("dialog", { name: "Mover série" });
  await move.getByLabel("Destino").selectOption("universe:world");
  const submit = move.getByRole("button", { name: "Mover série" });
  await submit.click();
  const impact = page.getByRole("dialog", { name: "Alterar vínculo do Códice?" });
  await expect(impact).toContainText("1 ficha e 0 eventos");
  await expect(move).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(move).toBeVisible();
  await submit.click();
  await impact.getByRole("button", { name: "Confirmar mudança" }).click();
  await expect(move).toBeHidden();
  await page.goto("/codex?bookId=v1");
  await expect(page.getByRole("link", { name: "Ver ficha de Navegante" })).toBeVisible();
});

test("cronologia compartilhada mantém a origem e bloqueia reordenação com filtro", async ({ page }) => {
  await seedUniverses(page);
  await page.goto("/codex/timeline?bookId=v1");
  for (const title of ["Chegada", "Partida"]) {
    await page.getByRole("button", { name: "Novo evento" }).click();
    await page.getByLabel("Título do evento").fill(title);
    await page.getByLabel("Data ou Era ficcional").fill("Marés");
    await page.getByLabel("Capítulo vinculado").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Salvar evento" }).click();
    await expect(page.getByRole("button", { name: new RegExp(title) }).first()).toBeVisible();
  }
  await page.goto("/codex/timeline?seriesId=saga");
  const down = page.getByRole("button", { name: "Mover Chegada para baixo" });
  await expect(down).toBeEnabled();
  await page.getByLabel("Buscar acontecimentos").fill("chegada");
  await expect(down).toBeDisabled();
  await page.getByLabel("Buscar acontecimentos").clear();
  await down.click();
  await expect(page.getByRole("list", { name: "Eventos cronológicos" }).getByRole("button").first()).toContainText("Partida");
  await expect(page.getByRole("article").getByRole("link")).toHaveAttribute("href", /bookId=v1/);
});
