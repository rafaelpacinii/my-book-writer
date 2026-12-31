import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBook } from "./books";
import { listCodexEntities } from "./codex";
import {
  completeCodexDraft,
  discardCodexDraft,
  listCodexDrafts,
  saveCodexDraft,
} from "./codexDrafts";
import { emptyDraftPayload } from "@/utils/codexDraftValidation";
import type { CodexScopeInput } from "@/types/codex";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const storage = new Map<string, string>();
const profile = "local-default-id";

beforeEach(() => {
  storage.clear();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function makeScope(): Promise<CodexScopeInput> {
  const book = await createBook({
    profile_id: profile,
    format_id: "fmt-br-14x21",
    font_preset_id: "font-merriweather",
    title: "Livro C04",
    author_name: "Autora",
  });
  return { profile_id: profile, book_id: book.id };
}

describe("codexDrafts API (C04 browser contract)", () => {
  it("keeps drafts unpublished, validates before completing, and is idempotent", async () => {
    const scope = await makeScope();
    const invalid = {
      ...emptyDraftPayload(),
      name: "  ",
      categories: [
        {
          key: "c1",
          name: "Dados",
          fields: [
            { key: "f1", label: "Origem", field_type: "short_text" as const, value: "  ", config: {} },
            { key: "f2", label: "Escala", field_type: "scale" as const, value: 0, config: {} },
          ],
        },
      ],
    };
    const draft = await saveCodexDraft({
      scope,
      kind: "character",
      payload_json: JSON.stringify(invalid),
      step_key: "categories",
    });

    expect(await listCodexEntities(scope)).toHaveLength(0);
    expect(await listCodexDrafts(scope)).toHaveLength(1);

    const blocked = await completeCodexDraft(scope, draft.id);
    expect(blocked.sheet).toBeNull();
    expect(blocked.errors.map((e) => e.field_key)).toEqual(["name", "f1"]);

    const complete = {
      ...invalid,
      name: "Irene Duarte",
      role: "Protagonista",
      categories: [
        {
          key: "c1",
          name: "Dados",
          fields: [
            { key: "f1", label: "Origem", field_type: "short_text" as const, value: "Farol", config: {} },
            { key: "f2", label: "Escala", field_type: "scale" as const, value: 0, config: {} },
          ],
        },
      ],
    };
    await saveCodexDraft({
      id: draft.id,
      scope,
      kind: "character",
      payload_json: JSON.stringify(complete),
      step_key: "review",
    });

    const first = await completeCodexDraft(scope, draft.id);
    expect(first.errors).toEqual([]);
    expect(first.sheet?.entity.name).toBe("Irene Duarte");
    expect(first.sheet?.entity.role).toBe("Protagonista");

    const second = await completeCodexDraft(scope, draft.id);
    expect(second.sheet?.entity.id).toBe(first.sheet?.entity.id);
    expect(await listCodexEntities(scope)).toHaveLength(1);
    expect(await listCodexDrafts(scope)).toHaveLength(0);
  });

  it("discards draft cleanly", async () => {
    const scope = await makeScope();
    const draft = await saveCodexDraft({
      scope,
      kind: "location",
      payload_json: JSON.stringify(emptyDraftPayload()),
      step_key: "identity",
    });
    expect(await discardCodexDraft(scope, draft.id)).toBe(true);
    expect(await listCodexDrafts(scope)).toHaveLength(0);
  });
});
