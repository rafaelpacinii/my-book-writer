import type { CodexFieldType, CodexJSON, CodexKind, CodexScopeInput, CodexSheet } from "./codex";

export type CodexDraftStepKey = "template" | "identity" | "categories" | "images" | "links" | "review";

export interface CodexDraftField {
  key: string;
  label: string;
  field_type: CodexFieldType;
  value: CodexJSON;
  config: Record<string, CodexJSON>;
  document_html?: string | null;
}

export interface CodexDraftCategory {
  key: string;
  name: string;
  fields: CodexDraftField[];
}

export interface CodexDraftStagedAsset {
  asset_id: string;
  original_filename: string;
  caption: string;
  is_primary: boolean;
}

export interface CodexDraftWorkLink {
  target_kind: "book" | "series";
  target_id: string;
}

export interface CodexDraftPayload {
  name: string;
  role: string;
  archetype: string;
  status: string;
  summary: string;
  tags: string[];
  categories: CodexDraftCategory[];
  staged_assets: CodexDraftStagedAsset[];
  work_links: CodexDraftWorkLink[];
}

export interface CodexSheetDraft {
  id: string;
  profile_id: string;
  book_id: string | null;
  series_id: string | null;
  universe_id: string | null;
  kind: CodexKind;
  entity_type_id: string | null;
  template_id: string | null;
  template_snapshot_json: string;
  payload_json: string;
  step_key: CodexDraftStepKey;
  completed_entity_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveCodexDraftInput {
  id?: string | null;
  scope: CodexScopeInput;
  kind: CodexKind;
  entity_type_id?: string | null;
  template_id?: string | null;
  template_snapshot_json?: string | null;
  payload_json: string;
  step_key?: CodexDraftStepKey | null;
}

export interface CodexDraftFieldError {
  category_key: string;
  field_key: string;
  field_label: string;
  step_key: CodexDraftStepKey;
  message: string;
}

export interface CompleteCodexDraftResult {
  sheet: CodexSheet | null;
  errors: CodexDraftFieldError[];
}
