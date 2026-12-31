use serde::{Deserialize, Serialize};
use sqlx::FromRow;

/// Metadados de uma imagem física gerenciada pelo aplicativo (contrato C05).
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct ImageAsset {
    pub id: String,
    pub profile_id: String,
    pub book_id: Option<String>,
    pub codex_entity_id: Option<String>,
    pub asset_kind: String,
    pub owner_kind: String,
    pub owner_id: String,
    pub status: String,
    pub orientation: i64,
    pub original_filename: String,
    pub storage_key: String,
    pub mime_type: String,
    pub width_px: i64,
    pub height_px: i64,
    pub byte_size: i64,
    pub sha256: String,
    pub created_at: String,
    pub updated_at: String,
}

/// Visão enriquecida de ativo compartilhado com contagem de referências vivas.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SharedAsset {
    #[serde(flatten)]
    pub asset: ImageAsset,
    pub reference_count: i64,
}

/// Vínculo explícito entre um ativo compartilhado e um proprietário lógico.
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct AssetReference {
    pub id: String,
    pub profile_id: String,
    pub asset_id: String,
    pub owner_kind: String,
    pub owner_id: String,
    pub role: String,
    pub created_at: String,
}

/// DTO legado para importação de capa de livro.
#[derive(Debug, Clone, Deserialize)]
pub struct ImportImageInput {
    pub book_id: String,
    pub original_filename: String,
    pub mime_type: String,
    pub width_px: i64,
    pub height_px: i64,
    pub data_base64: String,
}

/// DTO C05 para importar imagem em área temporária isolada por perfil/proprietário.
#[derive(Debug, Clone, Deserialize)]
pub struct StageAssetInput {
    pub profile_id: String,
    pub asset_kind: String,
    pub owner_kind: String,
    pub owner_id: String,
    pub original_filename: String,
    pub data_base64: String,
}

/// DTO C05 para promover um ativo temporário para armazenamento definitivo.
#[derive(Debug, Clone, Deserialize)]
pub struct CommitAssetInput {
    pub profile_id: String,
    pub asset_id: String,
    pub target_owner_kind: Option<String>,
    pub target_owner_id: Option<String>,
    pub asset_kind: Option<String>,
    pub role: Option<String>,
}

/// DTO C05 para anexar referência adicional a um ativo já existente no perfil.
#[derive(Debug, Clone, Deserialize)]
pub struct AttachAssetReferenceInput {
    pub profile_id: String,
    pub asset_id: String,
    pub owner_kind: String,
    pub owner_id: String,
    pub role: Option<String>,
}

/// DTO C05 para remover uma referência sem apagar originais compartilhados.
#[derive(Debug, Clone, Deserialize)]
pub struct DetachAssetReferenceInput {
    pub profile_id: String,
    pub asset_id: String,
    pub owner_kind: String,
    pub owner_id: String,
    pub role: Option<String>,
    pub delete_unreferenced: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetachAssetResult {
    pub asset_id: String,
    pub remaining_references: i64,
    pub original_preserved: bool,
    pub asset_deleted: bool,
}

/// DTO C05 para leitura autorizada por perfil de original ou miniatura descartável.
#[derive(Debug, Clone, Deserialize)]
pub struct ReadAssetMediaInput {
    pub profile_id: String,
    pub asset_id: String,
    pub variant: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CleanupStagingResult {
    pub removed_records: i64,
    pub removed_files: i64,
}
