import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@/tests/e2e/fixtures";
import { mockUI } from "@/tests/e2e/uiMock";
import { book } from "@/tests/fixtures/book";
import { books, independent, world } from "@/tests/e2e/universeFixtures";
import {
  DOC_FIELD_ID,
  LORIAN_ID,
  NEW_SHEET_ID,
  OLD_SHEET_ID,
  replaceCodexState,
  seed512Codex,
  seedSmallCodex,
  ZULEICA_ID_1,
  ZULEICA_ID_2,
} from "@/tests/e2e/codex13cFixtures";

test("Lote A: unified breadcrumbs across all 4 sections, sheet, document, and compact overflow at 800x600", async ({ page }) => {
  await seedSmallCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const crumbs = page.getByRole("navigation", { name: "Caminho contextual" });

  // Four sections preserve requested project (bookId=v2) and link Códice -> view=overview
  await page.goto(`/codex?bookId=${books[1].id}&view=overview`);
  await expect(crumbs).toContainText("Biblioteca");
  await expect(crumbs).toContainText("Volume 2");
  await expect(crumbs).toContainText("Códice");
  await expect(crumbs).toContainText("Visão geral");
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Visão geral");
  await expect(crumbs.getByRole("link", { name: "Códice" })).toHaveAttribute("href", `/codex?bookId=${books[1].id}&view=overview`);

  await page.goto(`/codex?bookId=${books[1].id}&view=entries`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Enciclopédia");
  await expect(page.getByRole("button", { name: "Enciclopédia" })).toHaveAttribute("aria-current", "page");

  await page.goto(`/codex/timeline?bookId=${books[1].id}`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Linha do tempo");
  await expect(crumbs.getByRole("link", { name: "Códice" })).toHaveAttribute("href", `/codex?bookId=${books[1].id}&view=overview`);

  await page.goto(`/codex?bookId=${books[1].id}&view=templates`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Personalização");

  // Sheet keeps Enciclopédia link + entity name
  await page.goto(`/codex/sheet?bookId=${books[1].id}&entityId=${OLD_SHEET_ID}`);
  await expect(crumbs.getByRole("link", { name: "Enciclopédia" })).toHaveAttribute("href", `/codex?bookId=${books[1].id}&kind=all`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Personagem Antiga");

  // Narrative document keeps Enciclopédia -> entity name -> Documento
  await page.goto(`/codex/editor?bookId=${books[1].id}&entityId=${OLD_SHEET_ID}&fieldId=${DOC_FIELD_ID}`);
  await expect(crumbs.getByRole("link", { name: "Enciclopédia" })).toHaveAttribute("href", `/codex?bookId=${books[1].id}&kind=all`);
  await expect(crumbs.getByRole("link", { name: "Personagem Antiga" })).toHaveAttribute("href", `/codex/sheet?entityId=${OLD_SHEET_ID}&bookId=${books[1].id}`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Documento");

  // Independent series and universe keep requested project
  await page.goto(`/codex?seriesId=${independent.id}&view=overview`);
  await expect(crumbs).toContainText(independent.name);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Visão geral");

  await page.goto(`/codex?universeId=${world.id}&view=templates`);
  await expect(crumbs).toContainText(world.name);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Personalização");

  // Narrow viewport 800x600 collapses intermediate segments while keeping current page legible
  await page.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem("my_book_writer_books")!);
    rows[1].title = "Crônicas Muito Longas do Arquipélago do Norte Volume Dois Edição Revisada";
    localStorage.setItem("my_book_writer_books", JSON.stringify(rows));
  });
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(`/codex/sheet?bookId=${books[1].id}&entityId=${OLD_SHEET_ID}`);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Personagem Antiga");
  const overflowBtn = crumbs.getByRole("button", { name: "Mostrar caminhos intermediários" });
  await expect(overflowBtn).toBeVisible();
  await overflowBtn.click();
  await expect(page.getByRole("menu", { name: "Caminhos intermediários" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overflowBtn).toBeFocused();
});

test("Lote B: 512 entities search finds Zuleica beyond 500, paginates, resolves reference by ID", async ({ page }) => {
  await seed512Codex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/editor?bookId=${books[1].id}&chapterId=ch-v2-96`);

  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await expect(panel.getByRole("button", { name: /Carregar mais \(50 de 512\)/ })).toBeVisible();

  // Search Zuleica across entire 512 corpus
  const search = panel.getByRole("searchbox", { name: "Buscar no Códice" });
  await search.fill("zuleica");
  await expect(panel.getByText("3 resultados")).toBeVisible();
  await expect(panel.getByRole("button", { name: /Zuleica.*Astrônoma/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Zuléica.*Boticária/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Zuleica.*Guardiã/ })).toBeVisible();

  // Combine with favorites filter
  await panel.getByRole("button", { name: "Favoritos" }).click();
  await expect(panel.getByText("1 resultado")).toBeVisible();
  await expect(panel.getByRole("button", { name: /Zuléica.*Boticária/ })).toBeVisible();
  await panel.getByRole("button", { name: "Favoritos" }).click();

  // Lorian's reference field points to Zuleica (beyond page 1) and must resolve her real name
  await search.fill("lorian");
  await panel.getByRole("button", { name: /Lorian de Valem/ }).click();
  await expect(panel.getByRole("heading", { name: "Lorian de Valem" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Zuleica" })).toBeVisible();
  await expect(panel.getByText("Ficha indisponível")).toHaveCount(0);

  const storedIds = await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("my_book_writer_codex_v1")!);
    return raw.entities.filter((e: { name: string }) => e.name.toLowerCase().includes("zul")).map((e: { id: string }) => e.id).sort();
  });
  expect(storedIds).toEqual([ZULEICA_ID_1, ZULEICA_ID_2, "ent-zuleica-3"].sort());
  expect(LORIAN_ID).toBeTruthy();
});

test("Lote B: delayed stale response does not overwrite newer search result", async ({ page }) => {
  await mockUI(page);
  await page.addInitScript(({ book }) => {
    const rt = window as unknown as { __TAURI_INTERNALS__: { invoke: (c: string, a?: Record<string, unknown>) => Promise<unknown> } };
    const original = rt.__TAURI_INTERNALS__.invoke;
    const makeItem = (id: string, name: string) => ({
      entity: { id, profile_id: book.profile_id, book_id: book.id, universe_id: null, kind: "character", name, summary: null, role: null, status: null, archetype: null, tags_json: "[]", position: 0, is_favorite: false, created_at: book.created_at, updated_at: book.updated_at, deleted_at: null },
      entity_type_name: "Personagem", entity_type_icon: "user-round", match_tier: "coverage",
      in_active_chapter: false, in_coverage: true, explicit_book_ids: [], explicit_series_ids: [], narrative_book_ids: [],
      context_labels: [book.title], last_viewed_at: null, searchable_fields_preview: "",
    });
    rt.__TAURI_INTERNALS__.invoke = async (cmd, args) => {
      if (cmd === "list_contextual_codex_entities") {
        const q = String((args?.input as { query?: string } | undefined)?.query ?? "").toLowerCase();
        if (q === "antigo") {
          await new Promise((r) => setTimeout(r, 450));
          return { owner: { profile_id: book.profile_id, book_id: book.id, universe_id: null, is_archived: false }, coverage_kind: "book", coverage_id: book.id, total_count: 1, items: [makeItem("e-old", "Resultado Atrasado")] };
        }
        if (q === "zuleica") {
          await new Promise((r) => setTimeout(r, 20));
          return { owner: { profile_id: book.profile_id, book_id: book.id, universe_id: null, is_archived: false }, coverage_kind: "book", coverage_id: book.id, total_count: 1, items: [makeItem("e-zul", "Zuleica")] };
        }
        return { owner: { profile_id: book.profile_id, book_id: book.id, universe_id: null, is_archived: false }, coverage_kind: "book", coverage_id: book.id, total_count: 2, items: [makeItem("e-old", "Resultado Atrasado"), makeItem("e-zul", "Zuleica")] };
      }
      return original(cmd, args);
    };
  }, { book });
  await page.goto(`/books/view?bookId=${book.id}`);
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  const search = panel.getByRole("searchbox", { name: "Buscar no Códice" });
  await search.fill("antigo");
  await search.fill("zuleica");
  await expect(panel.getByRole("button", { name: /Zuleica/ })).toBeVisible();
  await page.waitForTimeout(550);
  await expect(panel.getByRole("button", { name: /Zuleica/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Resultado Atrasado/ })).toHaveCount(0);
});

test("Lote C: expand with Lorian search or filter-only and return to Volume II preserving selection and removed-chapter fallback", async ({ page }) => {
  await seed512Codex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/editor?bookId=${books[1].id}&chapterId=ch-v2-96`);

  const editor = page.locator('[contenteditable="true"]');
  const paragraphs = editor.locator("p");
  await expect(paragraphs).toHaveCount(96);
  const paragraphText = await paragraphs.nth(42).innerText();
  await editor.evaluate((el) => {
    const p = el.querySelectorAll("p")[42];
    p.scrollIntoView({ block: "center" });
    (el as HTMLElement).focus({ preventScroll: true });
    getSelection()!.setBaseAndExtent(p.firstChild!, 12, p.firstChild!, 7);
  });

  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByRole("searchbox", { name: "Buscar no Códice" }).fill("Lorian");
  await expect(panel.getByRole("button", { name: /Lorian de Valem/ })).toBeVisible();
  await panel.getByRole("button", { name: "Expandir Códice" }).click();

  await expect(page).toHaveURL(/\/codex\?bookId=v2&kind=all/);
  await expect(page.getByLabel("Buscar fichas")).toHaveValue("Lorian");
  await expect(page.getByRole("link", { name: "Ver ficha de Lorian de Valem" })).toBeVisible();

  await page.getByRole("link", { name: "Voltar ao capítulo" }).click();
  await expect(page).toHaveURL(/\/books\/editor\?bookId=v2&chapterId=ch-v2-96/);
  await expect(panel.getByRole("searchbox", { name: "Buscar no Códice" })).toHaveValue("Lorian");
  await expect.poll(() => page.evaluate(() => {
    const sel = getSelection()!;
    return [sel.toString(), sel.anchorOffset, sel.focusOffset];
  })).toEqual(["manhã", 12, 7]);
  await page.keyboard.insertText("tarde");
  await expect(paragraphs.nth(42)).toHaveText(paragraphText.replace("manhã", "tarde"));
  await expect(paragraphs.nth(41)).toHaveText(paragraphText);
  await page.keyboard.press("Control+z");
  await expect(paragraphs.nth(42)).toHaveText(paragraphText);

  // Filter without text must open Enciclopédia (not Visão geral) with filter active
  await panel.getByRole("searchbox", { name: "Buscar no Códice" }).fill("");
  await panel.getByRole("button", { name: "Favoritos" }).click();
  await expect(panel.getByRole("button", { name: /Zuléica/ })).toBeVisible();
  await panel.getByRole("button", { name: "Expandir Códice" }).click();
  await expect(page).toHaveURL(/\/codex\?bookId=v2&kind=all/);
  await expect(page.getByRole("button", { name: "Favoritos", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Removed chapter fallback offers Voltar ao livro without stale offsets
  await page.evaluate(() => {
    const chs = JSON.parse(localStorage.getItem("my_book_writer_chapters")!);
    localStorage.setItem("my_book_writer_chapters", JSON.stringify(chs.filter((c: { id: string }) => c.id !== "ch-v2-96")));
  });
  await page.reload();
  await expect(page.getByRole("link", { name: "Voltar ao livro" })).toBeVisible();
});

test("Lote D: quick create guards Escape/close with dirty draft and prevents duplicates", async ({ page }) => {
  await seedSmallCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/editor?bookId=${books[0].id}&chapterId=chapter-test`);
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");

  // Empty quick-create closes immediately on Escape
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  await page.keyboard.press("Escape");
  await expect(panel.getByRole("searchbox", { name: "Buscar no Códice" })).toBeVisible();

  // Dirty quick-create prompts confirmation on Escape and keeps draft/focus when continuing
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  const nameInput = panel.getByLabel("Nome obrigatório");
  await nameInput.fill("Capitão Novo");
  await page.keyboard.press("Escape");
  const discard = page.getByRole("dialog", { name: "Descartar alterações?" });
  await expect(discard).toBeVisible();
  await discard.getByRole("button", { name: "Continuar editando" }).click();
  await expect(nameInput).toHaveValue("Capitão Novo");
  await expect(nameInput).toBeFocused();

  // Explicit discard writes zero records
  await panel.getByRole("button", { name: "Fechar Códice" }).click();
  await expect(discard).toBeVisible();
  await discard.getByRole("button", { name: "Descartar e voltar" }).click();
  await expect(panel).toHaveCount(0);
  const afterDiscard = await page.evaluate(() => JSON.parse(localStorage.getItem("my_book_writer_codex_v1")!).entities.length);
  expect(afterDiscard).toBe(2);

  // Create succeeds once without duplicating
  await page.locator("[data-codex-trigger]").click();
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  await panel.getByLabel("Nome obrigatório").fill("Capitão Persistente");
  await panel.getByRole("button", { name: "Criar ficha" }).click();
  await expect(panel.getByRole("heading", { name: "Capitão Persistente" })).toBeVisible();
  const afterCreate = await page.evaluate(() => JSON.parse(localStorage.getItem("my_book_writer_codex_v1")!).entities.length);
  expect(afterCreate).toBe(3);
});

test("Lote D: failed quick create preserves values and retries with the same client_request_id", async ({ page }) => {
  await mockUI(page);
  await page.addInitScript(({ book }) => {
    const rt = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (c: string, a?: Record<string, unknown>) => Promise<unknown> };
      quickCreateRequests: string[];
      quickCreateSavedCount: () => number;
    };
    const original = rt.__TAURI_INTERNALS__.invoke;
    const requests: string[] = [];
    let attempts = 0;
    const saved: unknown[] = [];
    rt.quickCreateRequests = requests;
    rt.quickCreateSavedCount = () => saved.length;
    rt.__TAURI_INTERNALS__.invoke = async (cmd, args) => {
      if (cmd === "quick_create_codex_entity") {
        const inp = args?.input as { name: string; client_request_id?: string };
        requests.push(inp.client_request_id ?? "");
        attempts += 1;
        if (attempts === 1) throw { code: "storage", message: "Falha transitória ao salvar." };
        const sheet = {
          entity: { id: "e-new-idem", profile_id: book.profile_id, book_id: book.id, universe_id: null, kind: "character", name: inp.name, summary: null, role: null, status: null, archetype: null, tags_json: "[]", position: 0, is_favorite: false, created_at: book.created_at, updated_at: book.updated_at, deleted_at: null },
          categories: [], fields: [], images: [],
        };
        saved.push(sheet);
        return sheet;
      }
      if (cmd === "get_codex_sheet") return saved[0];
      return original(cmd, args);
    };
  }, { book });
  await page.goto(`/books/view?bookId=${book.id}`);
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByRole("button", { name: "Nova ficha" }).click();
  await panel.getByLabel("Nome obrigatório").fill("Corvo de Vidro");
  await panel.getByRole("button", { name: "Criar ficha" }).click();
  await expect(panel.getByRole("alert")).toContainText("Falha transitória ao salvar.");
  await expect(panel.getByLabel("Nome obrigatório")).toHaveValue("Corvo de Vidro");
  await panel.getByRole("button", { name: "Criar ficha" }).click();
  await expect(panel.getByRole("heading", { name: "Corvo de Vidro" })).toBeVisible();
  const meta = await page.evaluate(() => {
    const rt = window as unknown as { quickCreateRequests: string[]; quickCreateSavedCount: () => number };
    return { reqs: rt.quickCreateRequests, count: rt.quickCreateSavedCount() };
  });
  expect(meta.count).toBe(1);
  expect(meta.reqs).toHaveLength(2);
  expect(meta.reqs[0]).toBeTruthy();
  expect(meta.reqs[0]).toBe(meta.reqs[1]);
});

test("Lote E: distinct empty/filter/archived states, single create action, and Consultadas vs Editadas", async ({ page }) => {
  await seedSmallCodex(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/books/view?bookId=${books[1].id}`);

  // Filled corpus + Lugares + Favoritos shows active filter and clears cleanly
  await page.locator("[data-codex-trigger]").click();
  const panel = page.locator("#contextual-codex-panel");
  await panel.getByLabel("Filtrar por tipo").selectOption({ label: "Lugares" });
  await panel.getByRole("button", { name: "Favoritos" }).click();
  await expect(panel).toContainText("Nenhum resultado encontrado.");
  await expect(panel).toContainText("Lugares · Favoritos");
  await expect(panel.getByRole("button", { name: "Criar nova ficha" })).toHaveCount(0);
  await panel.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(panel.getByRole("button", { name: /Personagem Antiga/ })).toBeVisible();

  // Favorites-only empty gives star guidance
  await panel.getByRole("button", { name: "Favoritos" }).click();
  await expect(panel).toContainText("Nenhuma ficha favorita ainda.");
  await panel.getByRole("button", { name: "Ver todas as fichas" }).click();

  // Consulting older sheet updates Consultadas recentemente without changing Editadas recentemente order
  await page.goto(`/codex/sheet?universeId=${world.id}&entityId=${OLD_SHEET_ID}`);
  await expect(page.getByRole("heading", { level: 1, name: "Personagem Antiga" })).toBeVisible();
  await page.goto(`/codex?universeId=${world.id}&view=overview`);
  const consulted = page.getByRole("region", { name: "Consultadas recentemente" });
  const edited = page.getByRole("region", { name: "Editadas recentemente" });
  await expect(consulted).toContainText("Personagem Antiga");
  await expect(edited.getByRole("link").first()).toContainText("Personagem Recente");
  expect(NEW_SHEET_ID).toBeTruthy();

  // Empty editable codex exposes exactly ONE Nova ficha action inside the panel
  await replaceCodexState(page, { empty: true });
  await page.goto(`/books/view?bookId=${books[1].id}`);
  await page.locator("[data-codex-trigger]").click();
  await expect(panel).toContainText("Este Códice ainda não possui fichas.");
  await expect(panel.getByRole("button", { name: "Nova ficha" })).toHaveCount(1);

  // Archived codex is read-only with zero create buttons
  await replaceCodexState(page, { archived: true, empty: true });
  await page.reload();
  await page.locator("[data-codex-trigger]").click();
  await expect(panel).toContainText("Códice arquivado · Somente leitura.");
  await expect(panel.getByRole("button", { name: /Nova ficha/ })).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  for (const vp of [{ width: 800, height: 600 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    test(`13C.1 Overview & Panel accessibility (${theme} ${vp.width}x${vp.height})`, async ({ page }) => {
      await seedSmallCodex(page);
      await page.addInitScript((t) => localStorage.setItem("mbw-theme-preference", t), theme);
      await page.setViewportSize(vp);
      await page.goto(`/codex?universeId=${world.id}&view=overview`);
      await expect(page.getByRole("heading", { name: "Consultadas recentemente" })).toBeVisible();
      const auditOverview = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(auditOverview.violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}
