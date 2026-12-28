use super::CodexCommandError;
use crate::domain::codex::*;
use crate::services::codex::CodexService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn record_book_writing_resume(
    state: State<'_, AppState>,
    input: RecordWritingResumeInput,
) -> Result<BookWritingResume, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .record_writing_resume(input)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn get_book_writing_resume(
    state: State<'_, AppState>,
    profile_id: String,
    book_id: String,
) -> Result<Option<BookWritingResumeStatus>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_book_writing_resume(&profile_id, &book_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn get_latest_writing_resume(
    state: State<'_, AppState>,
    profile_id: String,
) -> Result<Option<BookWritingResumeStatus>, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_latest_writing_resume(&profile_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn get_codex_panel_preferences(
    state: State<'_, AppState>,
    profile_id: String,
) -> Result<CodexPanelPreferences, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .get_panel_preferences(&profile_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn save_codex_panel_preferences(
    state: State<'_, AppState>,
    input: SaveCodexPanelPreferencesInput,
) -> Result<CodexPanelPreferences, CodexCommandError> {
    CodexService::new(&state.db_pool)
        .save_panel_preferences(input)
        .await
        .map_err(Into::into)
}
