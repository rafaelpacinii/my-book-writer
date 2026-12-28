use crate::domain::codex::CodexScope;
use crate::domain::worldbuilding::{
    ChapterPlotMetadata, EntityAppearance, TimelineEvent, UpdateChapterPlotInput,
};
use crate::error::AppError;
use sqlx::{FromRow, SqliteConnection};
use uuid::Uuid;

#[derive(FromRow)]
struct PlotRow {
    chapter_id: String,
    plot_status: String,
    plot_act: String,
    synopsis: String,
    pov_entity_id: Option<String>,
    location_entity_id: Option<String>,
    updated_at: String,
}

pub struct WorldbuildingRepository;

impl WorldbuildingRepository {
    pub async fn list_book_plot_metadata_in(
        conn: &mut SqliteConnection,
        book_id: &str,
    ) -> Result<Vec<ChapterPlotMetadata>, AppError> {
        let rows: Vec<PlotRow> = sqlx::query_as(
            "SELECT m.chapter_id, m.plot_status, m.plot_act, m.synopsis, \
             m.pov_entity_id, m.location_entity_id, m.updated_at \
             FROM chapter_plot_metadata m \
             JOIN chapters c ON c.id = m.chapter_id \
             WHERE c.book_id = ?1 AND c.deleted_at IS NULL",
        )
        .bind(book_id)
        .fetch_all(&mut *conn)
        .await?;

        let links: Vec<(String, String)> = sqlx::query_as(
            "SELECT l.chapter_id, l.entity_id \
             FROM chapter_codex_links l \
             JOIN chapters c ON c.id = l.chapter_id \
             WHERE c.book_id = ?1 AND c.deleted_at IS NULL AND l.link_role = 'appearance'",
        )
        .bind(book_id)
        .fetch_all(&mut *conn)
        .await?;

        Ok(rows
            .into_iter()
            .map(|r| {
                let linked_entity_ids = links
                    .iter()
                    .filter(|(cid, _)| cid == &r.chapter_id)
                    .map(|(_, eid)| eid.clone())
                    .collect();
                ChapterPlotMetadata {
                    chapter_id: r.chapter_id,
                    plot_status: r.plot_status,
                    plot_act: r.plot_act,
                    synopsis: r.synopsis,
                    pov_entity_id: r.pov_entity_id,
                    location_entity_id: r.location_entity_id,
                    linked_entity_ids,
                    updated_at: r.updated_at,
                }
            })
            .collect())
    }

    pub async fn upsert_chapter_plot_in(
        conn: &mut SqliteConnection,
        chapter_id: &str,
        input: &UpdateChapterPlotInput,
    ) -> Result<ChapterPlotMetadata, AppError> {
        let exists: Option<(String,)> =
            sqlx::query_as("SELECT id FROM chapters WHERE id = ?1 AND deleted_at IS NULL")
                .bind(chapter_id)
                .fetch_optional(&mut *conn)
                .await?;
        if exists.is_none() {
            return Err(AppError::NotFound("Capítulo não encontrado".into()));
        }

        sqlx::query(
            "INSERT INTO chapter_plot_metadata \
             (chapter_id, plot_status, plot_act, synopsis, pov_entity_id, location_entity_id, updated_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, datetime('now')) \
             ON CONFLICT(chapter_id) DO UPDATE SET \
               plot_status = excluded.plot_status, \
               plot_act = excluded.plot_act, \
               synopsis = excluded.synopsis, \
               pov_entity_id = excluded.pov_entity_id, \
               location_entity_id = excluded.location_entity_id, \
               updated_at = datetime('now')",
        )
        .bind(chapter_id)
        .bind(&input.plot_status)
        .bind(&input.plot_act)
        .bind(&input.synopsis)
        .bind(&input.pov_entity_id)
        .bind(&input.location_entity_id)
        .execute(&mut *conn)
        .await?;

        sqlx::query("DELETE FROM chapter_codex_links WHERE chapter_id = ?1")
            .bind(chapter_id)
            .execute(&mut *conn)
            .await?;

        if let Some(ref pov) = input.pov_entity_id {
            sqlx::query(
                "INSERT OR IGNORE INTO chapter_codex_links (chapter_id, entity_id, link_role, created_at) \
                 VALUES (?1, ?2, 'pov', datetime('now'))",
            )
            .bind(chapter_id)
            .bind(pov)
            .execute(&mut *conn)
            .await?;
        }
        if let Some(ref loc) = input.location_entity_id {
            sqlx::query(
                "INSERT OR IGNORE INTO chapter_codex_links (chapter_id, entity_id, link_role, created_at) \
                 VALUES (?1, ?2, 'location', datetime('now'))",
            )
            .bind(chapter_id)
            .bind(loc)
            .execute(&mut *conn)
            .await?;
        }
        for eid in &input.linked_entity_ids {
            sqlx::query(
                "INSERT OR IGNORE INTO chapter_codex_links (chapter_id, entity_id, link_role, created_at) \
                 VALUES (?1, ?2, 'appearance', datetime('now'))",
            )
            .bind(chapter_id)
            .bind(eid)
            .execute(&mut *conn)
            .await?;
        }

        let row: PlotRow = sqlx::query_as(
            "SELECT chapter_id, plot_status, plot_act, synopsis, pov_entity_id, location_entity_id, updated_at \
             FROM chapter_plot_metadata WHERE chapter_id = ?1",
        )
        .bind(chapter_id)
        .fetch_one(&mut *conn)
        .await?;

        Ok(ChapterPlotMetadata {
            chapter_id: row.chapter_id,
            plot_status: row.plot_status,
            plot_act: row.plot_act,
            synopsis: row.synopsis,
            pov_entity_id: row.pov_entity_id,
            location_entity_id: row.location_entity_id,
            linked_entity_ids: input.linked_entity_ids.clone(),
            updated_at: row.updated_at,
        })
    }

    pub async fn list_entity_appearances_in(
        conn: &mut SqliteConnection,
        entity_id: &str,
    ) -> Result<Vec<EntityAppearance>, AppError> {
        Ok(sqlx::query_as(
            "SELECT b.id AS book_id, b.title AS book_title, c.id AS chapter_id, \
             c.title AS chapter_title, c.position AS chapter_position, l.link_role \
             FROM chapter_codex_links l \
             JOIN chapters c ON c.id = l.chapter_id AND c.deleted_at IS NULL \
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL \
             WHERE l.entity_id = ?1 \
             ORDER BY b.position ASC, c.position ASC, l.link_role ASC",
        )
        .bind(entity_id)
        .fetch_all(&mut *conn)
        .await?)
    }

    pub async fn get_daily_goal_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<i64, AppError> {
        let row: Option<(i64,)> = sqlx::query_as(
            "SELECT daily_word_goal FROM writing_goals WHERE profile_id = ?1 AND book_id IS NULL",
        )
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(row.map(|r| r.0).unwrap_or(0))
    }

    pub async fn get_book_goal_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
    ) -> Result<i64, AppError> {
        let row: Option<(i64,)> = sqlx::query_as(
            "SELECT book_word_goal FROM writing_goals WHERE profile_id = ?1 AND book_id = ?2",
        )
        .bind(profile_id)
        .bind(book_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(row.map(|r| r.0).unwrap_or(0))
    }

    pub async fn set_daily_goal_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
        daily_word_goal: i64,
    ) -> Result<(), AppError> {
        let existing: Option<(String,)> = sqlx::query_as(
            "SELECT id FROM writing_goals WHERE profile_id = ?1 AND book_id IS NULL",
        )
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        if let Some((id,)) = existing {
            sqlx::query(
                "UPDATE writing_goals SET daily_word_goal = ?1, updated_at = datetime('now') WHERE id = ?2",
            )
            .bind(daily_word_goal)
            .bind(id)
            .execute(&mut *conn)
            .await?;
        } else {
            sqlx::query(
                "INSERT INTO writing_goals (id, profile_id, book_id, daily_word_goal, book_word_goal, updated_at) \
                 VALUES (?1, ?2, NULL, ?3, 0, datetime('now'))",
            )
            .bind(Uuid::now_v7().to_string())
            .bind(profile_id)
            .bind(daily_word_goal)
            .execute(&mut *conn)
            .await?;
        }
        Ok(())
    }

    pub async fn set_book_goal_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
        book_word_goal: i64,
    ) -> Result<(), AppError> {
        let existing: Option<(String,)> =
            sqlx::query_as("SELECT id FROM writing_goals WHERE profile_id = ?1 AND book_id = ?2")
                .bind(profile_id)
                .bind(book_id)
                .fetch_optional(&mut *conn)
                .await?;
        if let Some((id,)) = existing {
            sqlx::query(
                "UPDATE writing_goals SET book_word_goal = ?1, updated_at = datetime('now') WHERE id = ?2",
            )
            .bind(book_word_goal)
            .bind(id)
            .execute(&mut *conn)
            .await?;
        } else {
            sqlx::query(
                "INSERT INTO writing_goals (id, profile_id, book_id, daily_word_goal, book_word_goal, updated_at) \
                 VALUES (?1, ?2, ?3, 0, ?4, datetime('now'))",
            )
            .bind(Uuid::now_v7().to_string())
            .bind(profile_id)
            .bind(book_id)
            .bind(book_word_goal)
            .execute(&mut *conn)
            .await?;
        }
        Ok(())
    }

    pub async fn get_today_words_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<i64, AppError> {
        let row: Option<(i64,)> = sqlx::query_as(
            "SELECT words_written FROM writing_daily_logs \
             WHERE profile_id = ?1 AND log_date = date('now', 'localtime')",
        )
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(row.map(|r| r.0).unwrap_or(0))
    }

    pub async fn add_today_words_in(
        conn: &mut SqliteConnection,
        profile_id: &str,
        delta: i64,
    ) -> Result<(), AppError> {
        if delta <= 0 {
            return Ok(());
        }
        sqlx::query(
            "INSERT INTO writing_daily_logs (profile_id, log_date, words_written, updated_at) \
             VALUES (?1, date('now', 'localtime'), ?2, datetime('now')) \
             ON CONFLICT(profile_id, log_date) DO UPDATE SET \
               words_written = words_written + excluded.words_written, \
               updated_at = datetime('now')",
        )
        .bind(profile_id)
        .bind(delta)
        .execute(&mut *conn)
        .await?;
        Ok(())
    }

    pub async fn book_chapter_contents_in(
        conn: &mut SqliteConnection,
        book_id: &str,
    ) -> Result<Vec<String>, AppError> {
        let rows: Vec<(String,)> = sqlx::query_as(
            "SELECT content_json FROM chapters WHERE book_id = ?1 AND deleted_at IS NULL",
        )
        .bind(book_id)
        .fetch_all(&mut *conn)
        .await?;
        Ok(rows.into_iter().map(|r| r.0).collect())
    }

    pub async fn list_timeline_events_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<TimelineEvent>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id, title, era_label, description, \
             event_order, chapter_id, entity_ids_json, created_at, updated_at, deleted_at \
             FROM timeline_events \
             WHERE deleted_at IS NULL AND profile_id = ?1 \
               AND ((?2 IS NOT NULL AND book_id = ?2) OR (?3 IS NOT NULL AND universe_id = ?3) OR series_id = ?4) \
             ORDER BY event_order ASC, id ASC",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_all(&mut *conn)
        .await?)
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn create_timeline_event_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        title: &str,
        era_label: &str,
        description: &str,
        chapter_id: Option<&str>,
        entity_ids_json: &str,
    ) -> Result<TimelineEvent, AppError> {
        let (next_order,): (i64,) = sqlx::query_as(
            "SELECT COALESCE(MAX(event_order), -1) + 1 FROM timeline_events \
             WHERE deleted_at IS NULL AND profile_id = ?1 \
               AND ((?2 IS NOT NULL AND book_id = ?2) OR (?3 IS NOT NULL AND universe_id = ?3) OR series_id = ?4)",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_one(&mut *conn)
        .await?;

        let id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO timeline_events \
             (id, profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id, title, era_label, description, event_order, \
              chapter_id, entity_ids_json, created_at, updated_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'), datetime('now'))",
        )
        .bind(&id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .bind(&scope.origin_book_id).bind(&scope.origin_series_id)
        .bind(title)
        .bind(era_label)
        .bind(description)
        .bind(next_order)
        .bind(chapter_id)
        .bind(entity_ids_json)
        .execute(&mut *conn)
        .await?;

        Ok(sqlx::query_as(
            "SELECT id, profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id, title, era_label, description, \
             event_order, chapter_id, entity_ids_json, created_at, updated_at, deleted_at \
             FROM timeline_events WHERE id = ?1",
        )
        .bind(&id)
        .fetch_one(&mut *conn)
        .await?)
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn update_timeline_event_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        event_id: &str,
        title: &str,
        era_label: &str,
        description: &str,
        chapter_id: Option<&str>,
        entity_ids_json: &str,
    ) -> Result<TimelineEvent, AppError> {
        let res = sqlx::query(
            "UPDATE timeline_events \
             SET title = ?1, era_label = ?2, description = ?3, chapter_id = ?4, \
                 entity_ids_json = ?5, updated_at = datetime('now') \
             WHERE id = ?6 AND deleted_at IS NULL AND profile_id = ?7 \
               AND ((?8 IS NOT NULL AND book_id = ?8) OR (?9 IS NOT NULL AND universe_id = ?9) OR series_id = ?10)",
        )
        .bind(title)
        .bind(era_label)
        .bind(description)
        .bind(chapter_id)
        .bind(entity_ids_json)
        .bind(event_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .execute(&mut *conn)
        .await?;
        if res.rows_affected() == 0 {
            return Err(AppError::NotFound("Evento não encontrado".into()));
        }
        Ok(sqlx::query_as(
            "SELECT id, profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id, title, era_label, description, \
             event_order, chapter_id, entity_ids_json, created_at, updated_at, deleted_at \
             FROM timeline_events WHERE id = ?1",
        )
        .bind(event_id)
        .fetch_one(&mut *conn)
        .await?)
    }

    pub async fn reorder_timeline_events_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        ordered_ids: &[String],
    ) -> Result<(), AppError> {
        for (idx, event_id) in ordered_ids.iter().enumerate() {
            sqlx::query(
                "UPDATE timeline_events SET event_order = ?1, updated_at = datetime('now') \
                 WHERE id = ?2 AND deleted_at IS NULL AND profile_id = ?3 \
                   AND ((?4 IS NOT NULL AND book_id = ?4) OR (?5 IS NOT NULL AND universe_id = ?5) OR series_id = ?6)",
            )
            .bind(idx as i64)
            .bind(event_id)
            .bind(&scope.profile_id)
            .bind(&scope.book_id)
            .bind(&scope.universe_id)
        .bind(&scope.series_id)
            .execute(&mut *conn)
            .await?;
        }
        Ok(())
    }

    pub async fn delete_timeline_event_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        event_id: &str,
    ) -> Result<bool, AppError> {
        let res = sqlx::query(
            "UPDATE timeline_events SET deleted_at = datetime('now'), updated_at = datetime('now') \
             WHERE id = ?1 AND deleted_at IS NULL AND profile_id = ?2 \
               AND ((?3 IS NOT NULL AND book_id = ?3) OR (?4 IS NOT NULL AND universe_id = ?4) OR series_id = ?5)",
        )
        .bind(event_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .execute(&mut *conn)
        .await?;
        Ok(res.rows_affected() > 0)
    }
}
