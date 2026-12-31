use super::CodexCommandError;
use crate::domain::codex::{
    CodexScopeInput, CodexSheetDraft, CompleteCodexDraftResult, SaveCodexDraftInput,
};
use crate::services::codex::CodexService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn list_codex_drafts(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
) -> Result<Vec<CodexSheetDraft>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .list_drafts(scope)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn get_codex_draft(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    draft_id: String,
) -> Result<Option<CodexSheetDraft>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_draft(scope, &draft_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn save_codex_draft(
    state: State<'_, AppState>,
    input: SaveCodexDraftInput,
) -> Result<CodexSheetDraft, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .save_draft(input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn discard_codex_draft(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    draft_id: String,
) -> Result<bool, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .discard_draft(&state.storage_dir, scope, &draft_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn complete_codex_draft(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    draft_id: String,
) -> Result<CompleteCodexDraftResult, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .complete_draft(&state.storage_dir, scope, &draft_id)
        .await
        .map_err(Into::into)
}
