use super::CodexCommandError;
use crate::domain::codex::{
    CodexDocument, CodexDocumentVersion, CodexDocumentVersionSummary, CodexScopeInput,
    SaveCodexDocumentInput,
};
use crate::services::codex::CodexService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_or_create_codex_document(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    entity_id: String,
    field_id: String,
) -> Result<CodexDocument, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_or_create_document(scope, &entity_id, &field_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn save_codex_document(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    document_id: String,
    input: SaveCodexDocumentInput,
) -> Result<CodexDocument, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .save_document(scope, &document_id, input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn create_codex_document_version(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    document_id: String,
    description: Option<String>,
) -> Result<CodexDocumentVersion, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .create_document_version(scope, &document_id, description.as_deref())
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn list_codex_document_versions(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    document_id: String,
) -> Result<Vec<CodexDocumentVersionSummary>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_document_versions(scope, &document_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn get_codex_document_version(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    version_id: String,
) -> Result<Option<CodexDocumentVersion>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_document_version(scope, &version_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn restore_codex_document_version(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    document_id: String,
    version_id: String,
    expected_revision: i64,
) -> Result<CodexDocument, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .restore_document_version(scope, &document_id, &version_id, expected_revision)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn delete_codex_document_version(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    version_id: String,
) -> Result<bool, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .delete_document_version(scope, &version_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn set_codex_document_track_changes(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    document_id: String,
    enabled: bool,
) -> Result<CodexDocument, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .set_document_track_changes(scope, &document_id, enabled)
        .await
        .map_err(Into::into)
}
