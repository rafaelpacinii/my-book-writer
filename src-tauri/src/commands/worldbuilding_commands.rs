use crate::domain::codex::CodexScopeInput;
use crate::domain::worldbuilding::{
    ChapterPlotMetadata, CreateTimelineEventInput, EntityAppearance, TimelineEvent,
    UpdateChapterPlotInput, UpdateTimelineEventInput, UpdateWritingGoalsInput, WritingGoalsSummary,
};
use crate::services::worldbuilding_service::WorldbuildingService;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub async fn list_book_plot_metadata(
    state: State<'_, AppState>,
    book_id: String,
) -> Result<Vec<ChapterPlotMetadata>, String> {
    WorldbuildingService::new(&state.db_pool)
        .list_book_plot_metadata(&book_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_chapter_plot_metadata(
    state: State<'_, AppState>,
    chapter_id: String,
    input: UpdateChapterPlotInput,
) -> Result<ChapterPlotMetadata, String> {
    WorldbuildingService::new(&state.db_pool)
        .update_chapter_plot_metadata(&chapter_id, input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_entity_appearances(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    entity_id: String,
) -> Result<Vec<EntityAppearance>, String> {
    WorldbuildingService::new(&state.db_pool)
        .list_entity_appearances(scope, &entity_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_writing_goals_summary(
    state: State<'_, AppState>,
    profile_id: String,
    book_id: Option<String>,
) -> Result<WritingGoalsSummary, String> {
    WorldbuildingService::new(&state.db_pool)
        .get_writing_goals_summary(&profile_id, book_id.as_deref())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_writing_goals(
    state: State<'_, AppState>,
    input: UpdateWritingGoalsInput,
) -> Result<WritingGoalsSummary, String> {
    WorldbuildingService::new(&state.db_pool)
        .update_writing_goals(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_timeline_events(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
) -> Result<Vec<TimelineEvent>, String> {
    WorldbuildingService::new(&state.db_pool)
        .list_timeline_events(scope)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn create_timeline_event(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    input: CreateTimelineEventInput,
) -> Result<TimelineEvent, String> {
    WorldbuildingService::new(&state.db_pool)
        .create_timeline_event(scope, input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_timeline_event(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    event_id: String,
    input: UpdateTimelineEventInput,
) -> Result<TimelineEvent, String> {
    WorldbuildingService::new(&state.db_pool)
        .update_timeline_event(scope, &event_id, input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn reorder_timeline_events(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    ordered_ids: Vec<String>,
) -> Result<Vec<TimelineEvent>, String> {
    WorldbuildingService::new(&state.db_pool)
        .reorder_timeline_events(scope, ordered_ids)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn delete_timeline_event(
    state: State<'_, AppState>,
    scope: CodexScopeInput,
    event_id: String,
) -> Result<bool, String> {
    WorldbuildingService::new(&state.db_pool)
        .delete_timeline_event(scope, &event_id)
        .await
        .map_err(|e| e.to_string())
}
