import type { Page } from "@playwright/test";
import { book, chapter } from "@/tests/fixtures/book";
import { test, expect } from "@/tests/e2e/fixtures";

async function setup(page: Page, area: "grid" | "list", fail = false, extra = 0) {
  await page.addInitScript(({ chapter, fail, extra }) => {
    const key = "my_book_writer_chapters";
    if (!sessionStorage.getItem("live-order-seeded")) {
      localStorage.setItem(key, JSON.stringify(["Farol", "Travessia", "Retorno", ...Array.from({ length: extra }, (_, i) => `Cena ${i + 4}`)].map((title, position) =>
        ({ ...chapter, id: `c${position}`, title, position }))));
      sessionStorage.setItem("live-order-seeded", "yes");
    }
    let writes = 0;
    document.addEventListener("DOMContentLoaded", () => { document.documentElement.dataset.writes = String(writes); });
    const setItem = Storage.prototype.setItem;
    let reject = fail && !sessionStorage.getItem("live-order-rejected");
    Storage.prototype.setItem = function (name, value) {
      if (this === localStorage && name === key) {
        const root = document.documentElement;
        root.dataset.writes = String(++writes);
        if (reject) {
          reject = false;
          sessionStorage.setItem("live-order-rejected", "yes");
          throw new Error("Falha sintética ao ordenar");
        }
      }
      return setItem.call(this, name, value);
    };
  }, { chapter, fail, extra });
  await page.goto(area === "grid" ? `/books/view?bookId=${book.id}` : `/books/editor?bookId=${book.id}&chapterId=c0`);
  const handle = page.getByRole("button", { name: "Arrastar Farol" });
  if (area === "list" && !await handle.isVisible()) {
    await page.getByTitle("Abrir lista de capítulos").click();
  }
  await expect(handle).toBeVisible();
  const cards = page.locator("[data-drag-id]");
  const ids = () => cards.evaluateAll(items => items.map(item => item.getAttribute("data-drag-id")));
  return { handle, ids, writes: page.locator("html"), cards };
}

for (const area of ["grid", "list"] as const) {
  test(`${area} displaces its neighbor with pointer held and saves once on release`, async ({ page }, info) => {
    const { handle, ids, writes } = await setup(page, area);
    const neighbor = page.locator('[data-drag-id="c1"]');
    const before = (await neighbor.boundingBox())!;
    const start = (await handle.boundingBox())!;
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(before.x + before.width * 0.8, before.y + before.height * 0.8, { steps: 15 });
    await expect.poll(ids).toEqual(["c1", "c0", "c2"]);
    await expect.poll(() => neighbor.boundingBox()).not.toMatchObject({ x: before.x, y: before.y });
    await expect(writes).toHaveAttribute("data-writes", "0");
    await info.attach("pointer-held", { body: await page.screenshot(), contentType: "image/png" });
    await page.mouse.up();
    await expect(writes).toHaveAttribute("data-writes", "1");
    await expect(handle).toBeFocused();
    const after = await ids();
    await page.reload();
    await expect.poll(ids).toEqual(["c1", "c0", "c2"]);
    await info.attach("ids.json", {
      body: JSON.stringify({ before: ["c0", "c1", "c2"], during: ["c1", "c0", "c2"], after, reloaded: await ids() }),
      contentType: "application/json",
    });
  });
}

test("keyboard cancellation and a rejected write restore confirmed order and focus", async ({ page }) => {
  const { handle, ids, writes } = await setup(page, "grid", true);
  await handle.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect.poll(ids).toEqual(["c1", "c0", "c2"]);
  await page.keyboard.press("Escape");
  await expect.poll(ids).toEqual(["c0", "c1", "c2"]);
  await expect(writes).toHaveAttribute("data-writes", "0");
  await expect(handle).toBeFocused();
  await handle.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect.poll(ids).toEqual(["c1", "c0", "c2"]);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Não foi possível salvar a ordem.", { exact: false })).toBeVisible();
  await expect.poll(ids).toEqual(["c0", "c1", "c2"]);
  await expect(writes).toHaveAttribute("data-writes", "1");
  await expect(handle).toBeFocused();
  await page.reload();
  await expect.poll(ids).toEqual(["c0", "c1", "c2"]);
});

test("drop into an empty stage preserves chapter position and metadata", async ({ page }) => {
  await setup(page, "grid");
  const metadata = {
    chapter_id: "c0", plot_status: "draft", plot_act: "Ato 2", synopsis: "Um farol em silêncio",
    pov_entity_id: "irene", location_entity_id: "ilha", linked_entity_ids: ["irene", "diario"],
  };
  await page.evaluate(metadata => localStorage.setItem("my_book_writer_worldbuilding_v1",
    JSON.stringify({ plotByChapter: { c0: metadata } })), metadata);
  await page.reload();
  await page.getByRole("button", { name: "Quadro de Trama" }).click();
  const destination = page.getByRole("region", { name: "Revisado", exact: true });
  await expect(destination).toContainText("Nenhum capítulo");
  const handle = page.getByRole("button", { name: "Arrastar Farol" });
  const start = (await handle.boundingBox())!;
  const end = (await destination.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + 45, { steps: 10 });
  await expect(destination).toHaveAttribute("data-drop-active", "true");
  await expect(destination.getByRole("link", { name: "Farol" })).toBeVisible();
  await page.mouse.up();
  await expect(destination.getByRole("link", { name: "Farol" })).toBeVisible();
  await expect(handle).toBeFocused();
  const saved = await page.evaluate(() => ({
    plot: JSON.parse(localStorage.getItem("my_book_writer_worldbuilding_v1") ?? "{}").plotByChapter.c0,
    chapters: JSON.parse(localStorage.getItem("my_book_writer_chapters") ?? "[]"),
  }));
  expect(saved.plot).toMatchObject({ ...metadata, plot_status: "revised" });
  expect(saved.chapters.map((chapter: { id: string; position: number }) => [chapter.id, chapter.position]))
    .toEqual([["c0", 0], ["c1", 1], ["c2", 2]]);
});

test("edge scroll and Escape leave the confirmed order intact with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { handle, writes, ids } = await setup(page, "list", false, 22);
  const container = page.locator("[data-drag-id]").first().locator("..");
  const bounds = (await container.boundingBox())!;
  const start = (await handle.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height - 10, { steps: 12 });
  await expect.poll(() => container.evaluate(node => node.scrollTop)).toBeGreaterThan(50);
  expect(await container.evaluate(node => node.getAnimations({ subtree: true })
    .some(animation => animation.id === "mbw-drag-order"))).toBe(false);
  await expect(writes).toHaveAttribute("data-writes", "0");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(async () => (await ids()).slice(0, 3)).toEqual(["c0", "c1", "c2"]);
  await expect(writes).toHaveAttribute("data-writes", "0");
  await expect(handle).toBeFocused();
});

test("image file drop and text selection retain their own behavior", async ({ page }) => {
  await page.goto("/books/new");
  const drop = page.locator("label").filter({ hasText: "Arraste uma capa" });
  await drop.evaluate(label => {
    const dataTransfer = new DataTransfer();
    const pixels = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII="),
      character => character.charCodeAt(0));
    dataTransfer.items.add(new File([pixels], "capa.png", { type: "image/png" }));
    label.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
  });
  await expect(page.getByText("Capa personalizada ativa.")).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-drag-active", "true");
  await page.goto(`/books/editor?bookId=${book.id}&chapterId=${chapter.id}`);
  const text = page.locator('[contenteditable="true"] p').first();
  const bounds = (await text.boundingBox())!;
  await page.mouse.move(bounds.x + 4, bounds.y + 8);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 120, bounds.y + 8, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString().trim().length ?? 0)).toBeGreaterThan(4);
  await expect(page.locator("body")).not.toHaveAttribute("data-drag-active", "true");
});

test("C01 hover returns after Escape and yields to C02 while the pointer is held", async ({ page }) => {
  const { handle, ids, writes } = await setup(page, "grid");
  const motion = await page.locator("html").evaluate(root => getComputedStyle(root).getPropertyValue("--motion-shadow-card"));
  test.skip(!motion.trim(), "Requires the Phase 11 motion stylesheet");
  const origin = page.locator('[data-drag-id="c0"] [data-motion="card"]');
  await handle.hover();
  await expect.poll(() => origin.evaluate(card => getComputedStyle(card).boxShadow)).not.toBe("none");
  const start = (await handle.boundingBox())!;
  const target = (await page.locator('[data-drag-id="c1"]').boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(start.x + 8, start.y + 8, { steps: 4 });
  await expect(page.locator("body")).toHaveAttribute("data-drag-active", "true");
  await expect.poll(() => origin.evaluate(card => getComputedStyle(card).boxShadow)).toBe("none");
  await page.mouse.move(target.x + target.width * 0.8, target.y + target.height * 0.8, { steps: 10 });
  await expect.poll(ids).toEqual(["c1", "c0", "c2"]);
  await expect(writes).toHaveAttribute("data-writes", "0");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect.poll(ids).toEqual(["c0", "c1", "c2"]);
  await expect(handle).toBeFocused();
  await handle.hover();
  await expect.poll(() => origin.evaluate(card => getComputedStyle(card).boxShadow)).not.toBe("none");
  await expect(writes).toHaveAttribute("data-writes", "0");
});
