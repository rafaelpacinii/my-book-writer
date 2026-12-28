export type CodexKind = "character" | "location" | "lore";
export type CodexFilterKind = "all" | CodexKind | string;
export type CodexViewSection = "entries" | "overview" | "timeline" | "templates";
export type CodexFieldType = "short_text" | "long_text" | "tags" | "scale" | "reference" | "document";
export type CodexJSON = string | number | boolean | null | CodexJSON[] | { [key: string]: CodexJSON };

export interface CodexEntityType {
  usage_count?: number;
  id: string;
  profile_id: string;
  slug: string;
  name: string;
  plural_name: string;
  family: CodexKind;
  icon: string;
  can_be_pov: boolean;
  can_be_location: boolean;
  default_template_id: string | null;
  is_system: boolean;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexEntity {
  primary_image_id?: string | null;
  id: string;
  profile_id: string;
  book_id: string | null;
  universe_id: string | null;
  series_id?: string | null;
  origin_book_id?: string | null;
  origin_series_id?: string | null;
  kind: CodexKind;
  entity_type_id?: string | null;
  is_favorite?: boolean;
  name: string;
  summary: string | null;
  role: string | null;
  status: string | null;
  archetype: string | null;
  tags_json: string;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexCategory {
  id: string;
  entity_id: string;
  name: string;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexField {
  id: string;
  category_id: string;
  label: string;
  field_type: CodexFieldType;
  value_json: string;
  config_json: string;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexImage {
  id: string;
  entity_id: string;
  image_asset_id: string;
  caption: string | null;
  is_primary: boolean;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexTemplate {
  id: string;
  profile_id: string;
  kind: CodexKind;
  name: string;
  preset_key: string | null;
  schema_json: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CodexSheet {
  entity: CodexEntity;
  categories: CodexCategory[];
  fields: CodexField[];
  images: CodexImage[];
}

export type CodexScopeInput = { profile_id: string } & (
  | { book_id: string; universe_id?: null; series_id?: null }
  | { universe_id: string; book_id?: null; series_id?: null }
  | { series_id: string; book_id?: null; universe_id?: null }
);
export interface CodexScope {
  profile_id: string; book_id: string | null; universe_id: string | null; series_id?: string | null; origin_book_id?: string | null; origin_series_id?: string | null; is_archived: boolean;
}
export interface CodexContext { id: string; name: string; kind: "book" | "series" | "universe"; is_archived: boolean }
export interface CodexFieldInput {
  id?: string | null; label: string; field_type: CodexFieldType; value: CodexJSON; config: Record<string, CodexJSON>;
}
export interface CodexCategoryInput { id?: string | null; name: string; fields: CodexFieldInput[] }
export interface CreateCodexEntityInput {
  scope: CodexScopeInput; kind: CodexKind; entity_type_id?: string | null; name: string; template_id?: string | null;
}
export interface UpdateCodexEntityInput {
  name?: string; summary?: string; role?: string; status?: string; archetype?: string; tags?: string[];
  entity_type_id?: string | null; is_favorite?: boolean;
}
export interface CreateCodexEntityTypeInput {
  profile_id: string; name: string; plural_name: string; family: CodexKind;
  icon?: string; can_be_pov?: boolean; can_be_location?: boolean; default_template_id?: string | null;
}
export interface UpdateCodexEntityTypeInput {
  name?: string; plural_name?: string; icon?: string;
  can_be_pov?: boolean; can_be_location?: boolean; default_template_id?: string | null;
}
export interface DeleteCodexEntityTypeInput {
  profile_id: string; id: string; remap_to_type_id?: string | null;
}
export interface ImportCodexImageInput { original_filename: string; data_url: string }
export interface UpdateCodexImageInput { caption: string; is_primary: boolean }
export interface CodexStoredAsset { id: string; entity_id: string; data_url: string; sha256: string; width: number; height: number }
export * from "./codexContext";
