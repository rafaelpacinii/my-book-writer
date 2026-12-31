use super::{CodexFieldType, CodexKind, CodexScopeInput, CodexSheet};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CodexSheetDraft {
    pub id: String,
    pub profile_id: String,
    pub book_id: Option<String>,
    pub series_id: Option<String>,
    pub universe_id: Option<String>,
    pub kind: String,
    pub entity_type_id: Option<String>,
    pub template_id: Option<String>,
    pub template_snapshot_json: String,
    pub payload_json: String,
    pub step_key: String,
    pub completed_entity_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexDraftField {
    pub key: String,
    pub label: String,
    pub field_type: CodexFieldType,
    pub value: Value,
    #[serde(default)]
    pub config: Value,
    #[serde(default)]
    pub document_html: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexDraftCategory {
    pub key: String,
    pub name: String,
    #[serde(default)]
    pub fields: Vec<CodexDraftField>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexDraftStagedAsset {
    pub asset_id: String,
    pub original_filename: String,
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub is_primary: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexDraftWorkLink {
    pub target_kind: String,
    pub target_id: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct CodexDraftPayload {
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub role: String,
    #[serde(default)]
    pub archetype: String,
    #[serde(default)]
    pub status: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub categories: Vec<CodexDraftCategory>,
    #[serde(default)]
    pub staged_assets: Vec<CodexDraftStagedAsset>,
    #[serde(default)]
    pub work_links: Vec<CodexDraftWorkLink>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SaveCodexDraftInput {
    pub id: Option<String>,
    pub scope: CodexScopeInput,
    pub kind: CodexKind,
    pub entity_type_id: Option<String>,
    pub template_id: Option<String>,
    pub template_snapshot_json: Option<String>,
    pub payload_json: String,
    pub step_key: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexDraftFieldError {
    pub category_key: String,
    pub field_key: String,
    pub field_label: String,
    pub step_key: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompleteCodexDraftResult {
    pub sheet: Option<CodexSheet>,
    pub errors: Vec<CodexDraftFieldError>,
}
