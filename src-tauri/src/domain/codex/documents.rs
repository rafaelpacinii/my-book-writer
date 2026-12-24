use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CodexDocument {
    pub id: String,
    pub field_id: String,
    pub entity_id: String,
    pub title: String,
    pub content_json: String,
    pub content_revision: i64,
    pub track_changes_enabled: bool,
    pub created_at: String,
    pub updated_at: String,
    pub deleted_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CodexDocumentVersion {
    pub id: String,
    pub document_id: String,
    pub version_number: i64,
    pub title: String,
    pub content_json: String,
    pub word_count: i64,
    pub description: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CodexDocumentVersionSummary {
    pub id: String,
    pub document_id: String,
    pub version_number: i64,
    pub title: String,
    pub word_count: i64,
    pub description: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SaveCodexDocumentInput {
    pub expected_revision: i64,
    pub title: String,
    pub content_json: String,
}
