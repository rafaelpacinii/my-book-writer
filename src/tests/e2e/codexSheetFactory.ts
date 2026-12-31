import { expect, type Page } from "@playwright/test";

export interface CompleteSheetOptions {
  name: string;
  role?: string;
  archetype?: string;
  status?: string;
  summary?: string;
  tags?: string;
  scale?: number;
  kind?: "character" | "location" | "lore";
  attachImagePath?: string;
}

/** Preenche todos os campos obrigatórios visíveis no passo Categorias (zero é válido em escalas). */
export async function fillRequiredDraftFields(page: Page, options?: { scale?: number }) {
  const section = page.getByRole("region", { name: "Categorias" });
  const textboxes = section.locator('input[type="text"], input:not([type]), textarea');
  const count = await textboxes.count();
  for (let i = 0; i < count; i += 1) {
    const field = textboxes.nth(i);
    const val = await field.inputValue();
    if (!val.trim()) {
      await field.fill(`Conteúdo ${i + 1}`);
    }
  }
  const numbers = section.locator('input[type="number"]');
  const numCount = await numbers.count();
  for (let i = 0; i < numCount; i += 1) {
    await numbers.nth(i).fill(String(options?.scale ?? 0));
  }
}

/** Entra no modo de edição do dossiê aberto em leitura. */
export async function enterSheetEditMode(page: Page) {
  await expect(page).toHaveURL(/\/codex\/sheet\?/);
  const doneBtn = page.getByRole("button", { name: "Concluir edição" }).first();
  const editBtn = page.getByRole("button", { name: "Editar ficha", exact: true }).first();
  await expect(doneBtn.or(editBtn)).toBeVisible();
  if (await editBtn.isVisible()) {
    await editBtn.click();
    await expect(doneBtn).toBeVisible();
  }
}

/**
 * Fábrica reutilizável (Fases 14–21) para criar uma ficha completa pelo fluxo /codex/new.
 * Garante chegada ao dossiê em modo de leitura.
 */
export async function createCompleteSheet(page: Page, options: CompleteSheetOptions) {
  await page.getByRole("button", { name: "Nova ficha", exact: true }).click();
  await expect(page).toHaveURL(/\/codex\/new\?/);

  if (options.kind) {
    const label = options.kind === "location" ? "Lugar" : options.kind === "lore" ? "Conceito" : "Personagem";
    await page.getByLabel("Tipo de ficha").selectOption({ label });
  }
  await page.getByRole("button", { name: "Próximo", exact: true }).click();

  await page.getByLabel("Nome da ficha").fill(options.name);
  if (options.role) await page.getByLabel("Papel na história").fill(options.role);
  if (options.archetype) await page.getByLabel("Título ou arquétipo").fill(options.archetype);
  if (options.status) await page.getByLabel("Status").fill(options.status);
  if (options.summary) await page.getByLabel("Resumo").fill(options.summary);
  if (options.tags) await page.getByLabel("Tags").fill(options.tags);
  await page.getByRole("button", { name: "Próximo", exact: true }).click();

  await fillRequiredDraftFields(page, { scale: options.scale });
  await page.getByRole("button", { name: "Próximo", exact: true }).click();

  if (options.attachImagePath) {
    await page.getByRole("region", { name: "Imagens" }).locator('input[type="file"]').setInputFiles(options.attachImagePath);
    await expect(page.getByRole("region", { name: "Imagens" }).getByRole("listitem")).toHaveCount(1);
  }
  await page.getByRole("button", { name: "Próximo", exact: true }).click(); // Vínculos
  await page.getByRole("button", { name: "Próximo", exact: true }).click(); // Revisão

  await page.getByRole("button", { name: "Concluir ficha", exact: true }).click();
  await expect(page).toHaveURL(/\/codex\/sheet\?/);
  await expect(page.getByRole("heading", { level: 1, name: options.name, exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Editar ficha", exact: true }).first()).toBeVisible();
}
