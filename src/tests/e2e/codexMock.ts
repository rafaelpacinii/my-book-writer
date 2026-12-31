import type { Page } from "@playwright/test";
import { mockUI } from "@/tests/e2e/uiMock";
import { book } from "@/tests/fixtures/book";
import presets from "../../../src-tauri/resources/codex-presets.json" with { type: "json" };
import type { CodexSheet, CodexTemplate } from "@/types/codex";
import type { CodexDraftPayload, CodexSheetDraft, SaveCodexDraftInput } from "@/types/codexDraft";

export async function mockCodex(page: Page) {
  await mockUI(page);
  const preset = presets[0];
  const template: CodexTemplate = { id: "initial-character", profile_id: book.profile_id, kind: "character",
    name: preset.name, preset_key: preset.preset_key, schema_json: JSON.stringify(preset.categories),
    created_at: book.created_at, updated_at: book.updated_at, deleted_at: null };
  await page.addInitScript(({ book, template }) => {
    const runtime = window as unknown as { __TAURI_INTERNALS__: {
      invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown>;
    }; codexCalls: Record<string, number> };
    const original = runtime.__TAURI_INTERNALS__.invoke;
    runtime.codexCalls = {};
    const sheets: CodexSheet[] = [];
    const drafts: CodexSheetDraft[] = [];
    runtime.__TAURI_INTERNALS__.invoke = async (command, args) => {
      if (!command.includes("codex")) return original(command, args);
      runtime.codexCalls[command] = (runtime.codexCalls[command] ?? 0) + 1;
      if (command === "list_codex_contexts") return [{ id: book.id, name: book.title, kind: "book", is_archived: false }];
      if (command === "resolve_codex_scope") return { profile_id: book.profile_id, book_id: book.id, universe_id: null, is_archived: false };
      if (command === "list_codex_entity_types") return [
        { id: "type-character", profile_id: book.profile_id, slug: "character", name: "Personagem", plural_name: "Personagens",
          family: "character", icon: "user-round", can_be_pov: true, can_be_location: false, default_template_id: null,
          is_system: true, position: 0, created_at: book.created_at, updated_at: book.updated_at, deleted_at: null },
      ];
      if (command === "list_codex_templates") return [template];
      if (command === "list_codex_entities") {
        if (runtime.codexCalls[command] === 1) throw { code: "storage", message: "Não foi possível carregar as fichas." };
        return sheets.map((sheet) => sheet.entity);
      }
      if (command === "list_recent_codex_views") return [];
      if (command === "list_contextual_codex_entities") {
        return {
          owner: { profile_id: book.profile_id, book_id: book.id, universe_id: null, is_archived: false },
          coverage_kind: "book",
          coverage_id: book.id,
          total_count: sheets.length,
          items: sheets.map((s) => ({
            entity: s.entity,
            entity_type_name: "Personagem",
            entity_type_icon: "user-round",
            match_tier: "coverage",
            in_active_chapter: false,
            in_coverage: true,
            explicit_book_ids: [],
            explicit_series_ids: [],
            narrative_book_ids: [],
            context_labels: [book.title],
            last_viewed_at: null,
            searchable_fields_preview: "",
          })),
        };
      }
      if (command === "list_codex_drafts") return drafts.filter((d) => !d.completed_entity_id);
      if (command === "get_codex_draft") return drafts.find((d) => d.id === args?.draftId) ?? null;
      if (command === "save_codex_draft") {
        const input = args?.input as SaveCodexDraftInput;
        const id = input.id?.trim() || "draft-1";
        const next: CodexSheetDraft = {
          id,
          profile_id: book.profile_id,
          book_id: book.id,
          series_id: null,
          universe_id: null,
          kind: input.kind,
          entity_type_id: input.entity_type_id ?? null,
          template_id: input.template_id ?? null,
          template_snapshot_json: input.template_snapshot_json ?? "[]",
          payload_json: input.payload_json,
          step_key: input.step_key ?? "template",
          completed_entity_id: null,
          created_at: book.created_at,
          updated_at: book.updated_at,
        };
        const idx = drafts.findIndex((d) => d.id === id);
        if (idx >= 0) drafts[idx] = next;
        else drafts.push(next);
        return next;
      }
      if (command === "discard_codex_draft") {
        const idx = drafts.findIndex((d) => d.id === args?.draftId);
        if (idx >= 0) drafts.splice(idx, 1);
        return true;
      }
      if (command === "complete_codex_draft") {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (runtime.codexCalls[command] === 1) throw { code: "validation", message: "Não foi possível criar esta ficha. Tente novamente." };
        const draft = drafts.find((d) => d.id === args?.draftId);
        if (!draft) throw { code: "not_found", message: "Rascunho não encontrado." };
        const payload = JSON.parse(draft.payload_json) as CodexDraftPayload;
        const sheet: CodexSheet = { entity: { id: "native-sheet", profile_id: book.profile_id, book_id: book.id,
          universe_id: null, kind: draft.kind, name: payload.name, summary: payload.summary || null, role: payload.role || null, status: payload.status || null,
          archetype: payload.archetype || null, tags_json: JSON.stringify(payload.tags ?? []), position: 0, created_at: book.created_at, updated_at: book.updated_at, deleted_at: null },
          categories: [], fields: [], images: [] };
        sheets.push(sheet);
        draft.completed_entity_id = sheet.entity.id;
        return { sheet, errors: [] };
      }
      if (command === "get_codex_sheet") return sheets.find((sheet) => sheet.entity.id === args?.id);
      if (command === "create_codex_entity") {
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (runtime.codexCalls[command] === 1) throw { code: "validation", message: "Não foi possível criar esta ficha. Tente novamente." };
        const input = args?.input as { name: string };
        const sheet: CodexSheet = { entity: { id: "native-sheet", profile_id: book.profile_id, book_id: book.id,
          universe_id: null, kind: "character", name: input.name, summary: null, role: null, status: null,
          archetype: null, tags_json: "[]", position: 0, created_at: book.created_at, updated_at: book.updated_at, deleted_at: null },
          categories: [], fields: [], images: [] };
        sheets.push(sheet);
        return sheet;
      }
      throw new Error(`Comando Códice inesperado: ${command}`);
    };
  }, { book, template });
}
