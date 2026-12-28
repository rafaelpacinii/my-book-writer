use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChapterPlotMetadata {
    pub chapter_id: String,
    pub plot_status: String,
    pub plot_act: String,
    pub synopsis: String,
    pub pov_entity_id: Option<String>,
    pub location_entity_id: Option<String>,
    pub linked_entity_ids: Vec<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateChapterPlotInput {
    pub plot_status: String,
    pub plot_act: String,
    pub synopsis: String,
    pub pov_entity_id: Option<String>,
    pub location_entity_id: Option<String>,
    pub linked_entity_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct EntityAppearance {
    pub book_id: String,
    pub book_title: String,
    pub chapter_id: String,
    pub chapter_title: String,
    pub chapter_position: i64,
    pub link_role: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WritingGoalsSummary {
    pub profile_id: String,
    pub daily_word_goal: i64,
    pub today_words: i64,
    pub book_id: Option<String>,
    pub book_word_goal: i64,
    pub book_total_words: i64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateWritingGoalsInput {
    pub profile_id: String,
    pub daily_word_goal: Option<i64>,
    pub book_id: Option<String>,
    pub book_word_goal: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct TimelineEvent {
    pub id: String,
    pub profile_id: String,
    pub book_id: Option<String>,
    pub universe_id: Option<String>,
    pub series_id: Option<String>,
    pub origin_book_id: Option<String>,
    pub origin_series_id: Option<String>,
    pub title: String,
    pub era_label: String,
    pub description: String,
    pub event_order: i64,
    pub chapter_id: Option<String>,
    pub entity_ids_json: String,
    pub created_at: String,
    pub updated_at: String,
    pub deleted_at: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateTimelineEventInput {
    pub title: String,
    pub era_label: String,
    pub description: String,
    pub chapter_id: Option<String>,
    pub entity_ids: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateTimelineEventInput {
    pub title: String,
    pub era_label: String,
    pub description: String,
    pub chapter_id: Option<String>,
    pub entity_ids: Vec<String>,
}
