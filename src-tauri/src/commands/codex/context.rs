use super::CodexCommandError;
use crate::domain::codex::*;
use crate::services::codex::CodexService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn resolve_codex_context_tree(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    chapter_id: Option<String>,
) -> Result<CodexContextTree, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .resolve_context_tree(scope, chapter_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn list_contextual_codex_entities(
    state: State<'_, AppState>,
    input: ContextualCodexQueryInput,
) -> Result<ContextualCodexResult, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_contextual_entities(input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn list_codex_entity_work_links(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    entity_id: String,
) -> Result<CodexEntityWorkLinks, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_entity_work_links(scope, &entity_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn set_codex_entity_work_links(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    entity_id: String,
    input: SetCodexWorkLinksInput,
) -> Result<CodexEntityWorkLinks, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .set_entity_work_links(scope, &entity_id, input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn record_codex_entity_view(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    entity_id: String,
) -> Result<Option<CodexEntityView>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .record_entity_view(scope, &entity_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn list_recent_codex_views(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    limit: Option<i64>,
) -> Result<Vec<CodexEntityView>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_recent_views(scope, limit)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn quick_create_codex_entity(
    state: State<'_, AppState>,
    input: QuickCreateCodexEntityInput,
) -> Result<CodexSheet, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .quick_create_entity(input)
        .await
        .map_err(Into::into)
}
