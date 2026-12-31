import {
  browserCreateEntity,
  browserGetSheet,
  browserResolveScope,
  browserSaveStructure,
  browserUpdateEntity,
} from "@/lib/codex/browser";
import { browserSetEntityWorkLinks } from "@/lib/codex/browserContext";
import { cancelStagedAsset, commitStagedAsset, readAssetMedia } from "@/lib/api/assets";
import { browserImportCodexImage, browserUpdateCodexImage } from "@/lib/codex/gallery";
import { browserSaveCodexDocument, browserGetOrCreateCodexDocument } from "@/lib/codex/browserDocuments";
import { validateCodexDraft } from "@/utils/codexDraftValidation";
import { uuidV7 } from "@/utils/uuidV7";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";
import type {
  CodexDraftPayload,
  CodexSheetDraft,
  CompleteCodexDraftResult,
  SaveCodexDraftInput,
} from "@/types/codexDraft";

export const CODEX_DRAFTS_STORAGE_KEY = "my_book_writer_codex_drafts_v1";

function readAll(): CodexSheetDraft[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(CODEX_DRAFTS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CodexSheetDraft[]) : [];
  } catch {
    return [];
  }
}

function writeAll(rows: CodexSheetDraft[]): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(CODEX_DRAFTS_STORAGE_KEY, JSON.stringify(rows));
  }
}

function matchesScope(
  row: CodexSheetDraft,
  scope: { profile_id: string; book_id?: string | null; series_id?: string | null; universe_id?: string | null },
): boolean {
  return (
    row.profile_id === scope.profile_id &&
    (row.book_id ?? null) === (scope.book_id ?? null) &&
    (row.series_id ?? null) === (scope.series_id ?? null) &&
    (row.universe_id ?? null) === (scope.universe_id ?? null)
  );
}

export async function browserListCodexDrafts(scopeInput: CodexScopeInput): Promise<CodexSheetDraft[]> {
  const scope = browserResolveScope(scopeInput);
  return readAll()
    .filter((row) => matchesScope(row, scope) && !row.completed_entity_id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function browserGetCodexDraft(
  scopeInput: CodexScopeInput,
  draftId: string,
): Promise<CodexSheetDraft | null> {
  const scope = browserResolveScope(scopeInput);
  return readAll().find((row) => row.id === draftId && matchesScope(row, scope)) ?? null;
}

export async function browserSaveCodexDraft(input: SaveCodexDraftInput): Promise<CodexSheetDraft> {
  const scope = browserResolveScope(input.scope);
  if (scope.is_archived) {
    throw new Error("Este Códice está arquivado; seus dados continuam disponíveis para consulta.");
  }
  const rows = readAll();
  const id = input.id?.trim() || uuidV7();
  const now = new Date().toISOString();
  const existingIdx = rows.findIndex((row) => row.id === id && matchesScope(row, scope));
  if (existingIdx !== -1 && rows[existingIdx].completed_entity_id) {
    return rows[existingIdx];
  }
  const next: CodexSheetDraft = {
    id,
    profile_id: scope.profile_id,
    book_id: scope.book_id ?? null,
    series_id: scope.series_id ?? null,
    universe_id: scope.universe_id ?? null,
    kind: input.kind,
    entity_type_id: input.entity_type_id ?? null,
    template_id: input.template_id ?? null,
    template_snapshot_json: input.template_snapshot_json ?? "[]",
    payload_json: input.payload_json,
    step_key: input.step_key ?? "template",
    completed_entity_id: null,
    created_at: existingIdx !== -1 ? rows[existingIdx].created_at : now,
    updated_at: now,
  };
  if (existingIdx !== -1) rows[existingIdx] = next;
  else rows.push(next);
  writeAll(rows);
  return next;
}

export async function browserDiscardCodexDraft(
  scopeInput: CodexScopeInput,
  draftId: string,
): Promise<boolean> {
  const scope = browserResolveScope(scopeInput);
  const rows = readAll();
  const idx = rows.findIndex((row) => row.id === draftId && matchesScope(row, scope));
  if (idx === -1) return false;
  const [removed] = rows.splice(idx, 1);
  writeAll(rows);
  try {
    const payload = JSON.parse(removed.payload_json) as CodexDraftPayload;
    for (const asset of payload.staged_assets ?? []) {
      await cancelStagedAsset(scope.profile_id, asset.asset_id);
    }
  } catch {
    /* ignore malformed draft payload during cleanup */
  }
  return true;
}

export async function browserCompleteCodexDraft(
  scopeInput: CodexScopeInput,
  draftId: string,
): Promise<CompleteCodexDraftResult> {
  const scope = browserResolveScope(scopeInput);
  if (scope.is_archived) {
    throw new Error("Este Códice está arquivado; seus dados continuam disponíveis para consulta.");
  }
  const rows = readAll();
  const draft = rows.find((row) => row.id === draftId && matchesScope(row, scope));
  if (!draft) throw new Error("Rascunho não encontrado neste Códice.");

  if (draft.completed_entity_id) {
    const existing = browserGetSheet(scopeInput, draft.completed_entity_id);
    return { sheet: existing, errors: [] };
  }

  const payload = JSON.parse(draft.payload_json) as CodexDraftPayload;
  const errors = validateCodexDraft(payload);
  if (errors.length > 0) return { sheet: null, errors };

  const created: CodexSheet = browserCreateEntity({
    scope: scopeInput,
    kind: draft.kind,
    entity_type_id: draft.entity_type_id,
    name: payload.name.trim(),
    template_id: draft.template_id,
  });
  const entityId = created.entity.id;

  browserUpdateEntity(scopeInput, entityId, {
    name: payload.name.trim(),
    role: payload.role,
    archetype: payload.archetype,
    status: payload.status,
    summary: payload.summary,
    tags: payload.tags,
  });

  const saved = browserSaveStructure(
    scopeInput,
    entityId,
    payload.categories.map((cat) => ({
      name: cat.name,
      fields: cat.fields.map((f) => ({
        label: f.label,
        field_type: f.field_type,
        value: f.field_type === "document" ? { type: "doc", content: [] } : f.value,
        config: f.config ?? {},
      })),
    })),
  );

  for (const cat of payload.categories) {
    for (const field of cat.fields) {
      if (field.field_type !== "document") continue;
      const html = (field.document_html ?? "").trim();
      if (!html) continue;
      const persistedField = saved.fields.find(
        (f) => f.label === field.label && f.field_type === "document",
      );
      if (!persistedField) continue;
      const doc = browserGetOrCreateCodexDocument(scopeInput, entityId, persistedField.id);
      browserSaveCodexDocument(scopeInput, doc.id, {
        expected_revision: doc.content_revision,
        title: doc.title,
        content_json: JSON.stringify({ type: "doc", html }),
      });
    }
  }

  if (payload.work_links.length > 0) {
    browserSetEntityWorkLinks(scopeInput, entityId, {
      book_ids: payload.work_links.filter((l) => l.target_kind === "book").map((l) => l.target_id),
      series_ids: payload.work_links.filter((l) => l.target_kind === "series").map((l) => l.target_id),
    });
  }

  const hasPrimary = payload.staged_assets.some((a) => a.is_primary);
  for (let i = 0; i < payload.staged_assets.length; i += 1) {
    const staged = payload.staged_assets[i];
    const dataUrl = await readAssetMedia({
      profile_id: scope.profile_id,
      asset_id: staged.asset_id,
      variant: "original",
    });
    await commitStagedAsset({
      profile_id: scope.profile_id,
      asset_id: staged.asset_id,
      target_owner_kind: "codex_entity",
      target_owner_id: entityId,
      asset_kind: "gallery",
      role: "gallery",
    });
    const afterImport = await browserImportCodexImage(scopeInput, entityId, {
      original_filename: staged.original_filename,
      data_url: dataUrl,
    });
    const newImg = afterImport.images[afterImport.images.length - 1];
    if (newImg && (staged.caption || (hasPrimary ? staged.is_primary : i === 0))) {
      await browserUpdateCodexImage(scopeInput, entityId, newImg.id, {
        caption: staged.caption,
        is_primary: hasPrimary ? staged.is_primary : i === 0,
      });
    }
  }

  draft.completed_entity_id = entityId;
  draft.updated_at = new Date().toISOString();
  writeAll(rows);

  const finalSheet = browserGetSheet(scopeInput, entityId);
  return { sheet: finalSheet, errors: [] };
}
