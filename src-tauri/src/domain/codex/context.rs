use super::{CodexEntity, CodexKind, CodexScope, CodexScopeInput};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexProjectRef {
    pub kind: String,
    pub id: String,
    pub name: String,
    pub is_archived: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexCoverageRef {
    pub kind: String,
    pub id: String,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexActiveChapter {
    pub id: String,
    pub title: String,
    pub position: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexContextTreeNode {
    pub kind: String,
    pub id: String,
    pub name: String,
    pub entity_count: i64,
    pub series_volume: Option<i64>,
    pub is_archived: bool,
    pub children: Vec<CodexContextTreeNode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexContextTree {
    pub opened_project: CodexProjectRef,
    pub owner: CodexScope,
    pub owner_label: String,
    pub default_coverage: CodexCoverageRef,
    pub active_chapter: Option<CodexActiveChapter>,
    pub root: CodexContextTreeNode,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ContextualCodexQueryInput {
    pub scope: CodexScopeInput,
    pub coverage_kind: Option<String>,
    pub coverage_id: Option<String>,
    pub chapter_id: Option<String>,
    pub query: Option<String>,
    pub entity_type_id: Option<String>,
    pub kind: Option<CodexKind>,
    #[serde(default)]
    pub entity_ids: Option<Vec<String>>,
    pub favorites_only: Option<bool>,
    pub status: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContextualCodexEntity {
    pub entity: CodexEntity,
    pub entity_type_name: Option<String>,
    pub entity_type_icon: Option<String>,
    pub match_tier: String,
    pub in_active_chapter: bool,
    pub in_coverage: bool,
    pub explicit_book_ids: Vec<String>,
    pub explicit_series_ids: Vec<String>,
    pub narrative_book_ids: Vec<String>,
    pub context_labels: Vec<String>,
    pub last_viewed_at: Option<String>,
    pub searchable_fields_preview: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContextualCodexResult {
    pub owner: CodexScope,
    pub coverage_kind: String,
    pub coverage_id: String,
    pub total_count: i64,
    pub items: Vec<ContextualCodexEntity>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexEntityWorkLinks {
    pub entity_id: String,
    pub explicit_book_ids: Vec<String>,
    pub explicit_series_ids: Vec<String>,
    pub narrative_book_ids: Vec<String>,
    pub origin_book_id: Option<String>,
    pub origin_series_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SetCodexWorkLinksInput {
    pub book_ids: Vec<String>,
    pub series_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct CodexEntityView {
    pub profile_id: String,
    pub entity_id: String,
    pub last_viewed_at: String,
    pub view_count: i64,
    pub last_project_kind: Option<String>,
    pub last_project_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RecordWritingResumeInput {
    pub profile_id: String,
    pub book_id: String,
    pub chapter_id: Option<String>,
    pub scroll_offset: Option<i64>,
    pub selection_start: Option<i64>,
    pub selection_end: Option<i64>,
    pub selection_direction: Option<String>,
    pub view_mode: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct BookWritingResume {
    pub profile_id: String,
    pub book_id: String,
    pub chapter_id: Option<String>,
    pub scroll_offset: i64,
    pub selection_start: Option<i64>,
    pub selection_end: Option<i64>,
    pub selection_direction: Option<String>,
    pub view_mode: String,
    pub last_opened_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookWritingResumeStatus {
    pub resume: Option<BookWritingResume>,
    pub book_id: String,
    pub book_title: String,
    pub book_updated_at: String,
    pub book_word_count: i64,
    pub chapter_id: Option<String>,
    pub chapter_title: Option<String>,
    pub chapter_status: String,
    pub fallback_chapter_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct QuickCreateCodexEntityInput {
    pub scope: CodexScopeInput,
    pub name: String,
    pub kind: CodexKind,
    pub entity_type_id: Option<String>,
    pub summary: Option<String>,
    pub template_id: Option<String>,
    pub associate_book_id: Option<String>,
    pub associate_series_id: Option<String>,
    pub link_chapter_id: Option<String>,
    #[serde(default)]
    pub client_request_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodexPanelPreferences {
    pub profile_id: String,
    pub is_open_by_default: bool,
    pub panel_width: i64,
    pub density: String,
    pub shortcut: String,
    pub secondary_fields_by_type: BTreeMap<String, Vec<String>>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Default, Deserialize)]
pub struct SaveCodexPanelPreferencesInput {
    pub profile_id: String,
    pub is_open_by_default: Option<bool>,
    pub panel_width: Option<i64>,
    pub density: Option<String>,
    pub shortcut: Option<String>,
    pub secondary_fields_by_type: Option<BTreeMap<String, Vec<String>>>,
}
