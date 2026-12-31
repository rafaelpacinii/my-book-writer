/**
 * Metadados de um ativo de imagem registrado no SQLite e armazenado em disco (C05).
 */
export interface ImageAsset {
  id: string;
  profile_id: string;
  book_id: string | null;
  codex_entity_id: string | null;
  asset_kind: "cover" | "gallery" | "sheet_draft" | "map" | "temp";
  owner_kind: "book" | "codex_entity" | "series" | "universe" | "profile" | "draft_session";
  owner_id: string;
  status: "staging" | "active";
  orientation: number;
  original_filename: string;
  storage_key: string;
  mime_type: string;
  width_px: number;
  height_px: number;
  byte_size: number;
  sha256: string;
  created_at: string;
  updated_at: string;
}

/**
 * Parâmetros legados de importação de uma imagem em Base64 para gravação em disco.
 */
export interface ImportImageInput {
  book_id: string;
  original_filename: string;
  mime_type: string;
  width_px: number;
  height_px: number;
  data_base64: string;
}
