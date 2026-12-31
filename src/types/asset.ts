import type { ImageAsset } from "./image";

export type AssetKind = "cover" | "gallery" | "sheet_draft" | "map" | "temp";
export type AssetOwnerKind = "book" | "codex_entity" | "series" | "universe" | "profile" | "draft_session";
export type AssetReferenceOwnerKind = AssetOwnerKind | "map" | "cover_project";
export type AssetStatus = "staging" | "active";
export type AssetMediaVariant = "original" | "thumbnail";

export interface SharedAsset extends ImageAsset {
  reference_count: number;
}

export interface AssetReference {
  id: string;
  profile_id: string;
  asset_id: string;
  owner_kind: AssetReferenceOwnerKind;
  owner_id: string;
  role: string;
  created_at: string;
}

export interface StageAssetInput {
  profile_id: string;
  asset_kind: AssetKind;
  owner_kind: AssetOwnerKind;
  owner_id: string;
  original_filename: string;
  data_base64: string;
}

export interface CommitAssetInput {
  profile_id: string;
  asset_id: string;
  target_owner_kind?: AssetOwnerKind | null;
  target_owner_id?: string | null;
  asset_kind?: AssetKind | null;
  role?: string | null;
}

export interface AttachAssetReferenceInput {
  profile_id: string;
  asset_id: string;
  owner_kind: AssetReferenceOwnerKind;
  owner_id: string;
  role?: string | null;
}

export interface DetachAssetReferenceInput {
  profile_id: string;
  asset_id: string;
  owner_kind: AssetReferenceOwnerKind;
  owner_id: string;
  role?: string | null;
  delete_unreferenced?: boolean | null;
}

export interface DetachAssetResult {
  asset_id: string;
  remaining_references: number;
  original_preserved: boolean;
  asset_deleted: boolean;
}

export interface ReadAssetMediaInput {
  profile_id: string;
  asset_id: string;
  variant: AssetMediaVariant;
}

export interface CleanupStagingResult {
  removed_records: number;
  removed_files: number;
}
