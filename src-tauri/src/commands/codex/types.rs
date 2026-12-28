use super::CodexCommandError;
use crate::domain::codex::*;
use crate::services::codex::CodexService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn list_codex_entity_types(
    state: State<'_, AppState>,
    profile_id: String,
) -> Result<Vec<CodexEntityType>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_entity_types(&profile_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn create_codex_entity_type(
    state: State<'_, AppState>,
    input: CreateCodexEntityTypeInput,
) -> Result<CodexEntityType, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .create_entity_type(input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn update_codex_entity_type(
    state: State<'_, AppState>,
    profile_id: String,
    id: String,
    input: UpdateCodexEntityTypeInput,
) -> Result<CodexEntityType, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .update_entity_type(&profile_id, &id, input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn delete_codex_entity_type(
    state: State<'_, AppState>,
    input: DeleteCodexEntityTypeInput,
) -> Result<(), CodexCommandError> {
    CodexService::new(&state.db_pool)
        .delete_entity_type(input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn toggle_codex_entity_favorite(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    id: String,
    is_favorite: bool,
) -> Result<CodexEntity, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .toggle_entity_favorite(scope, &id, is_favorite)
        .await
        .map_err(Into::into)
}
