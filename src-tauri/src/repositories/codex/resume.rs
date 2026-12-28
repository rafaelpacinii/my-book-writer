use super::CodexRepository;
use crate::domain::codex::*;
use crate::error::AppError;
use sqlx::SqliteConnection;

impl CodexRepository {
    #[allow(clippy::too_many_arguments)]
    pub async fn upsert_writing_resume(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
        chapter_id: Option<&str>,
        scroll_offset: i64,
        selection_start: Option<i64>,
        selection_end: Option<i64>,
        selection_direction: Option<&str>,
        view_mode: &str,
    ) -> Result<BookWritingResume, AppError> {
        sqlx::query(
            "INSERT INTO book_writing_resume (
               profile_id, book_id, chapter_id, scroll_offset, selection_start,
               selection_end, selection_direction, view_mode, last_opened_at, updated_at
             ) VALUES (
               ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
               strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
               strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             )
             ON CONFLICT(profile_id, book_id) DO UPDATE SET
               chapter_id = excluded.chapter_id,
               scroll_offset = excluded.scroll_offset,
               selection_start = excluded.selection_start,
               selection_end = excluded.selection_end,
               selection_direction = excluded.selection_direction,
               view_mode = excluded.view_mode,
               last_opened_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
        )
        .bind(profile_id)
        .bind(book_id)
        .bind(chapter_id)
        .bind(scroll_offset)
        .bind(selection_start)
        .bind(selection_end)
        .bind(selection_direction)
        .bind(view_mode)
        .execute(&mut *conn)
        .await?;
        Self::get_writing_resume(conn, profile_id, book_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Retomada não encontrada".into()))
    }

    pub async fn get_writing_resume(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
    ) -> Result<Option<BookWritingResume>, AppError> {
        Ok(sqlx::query_as(
            "SELECT profile_id, book_id, chapter_id, scroll_offset, selection_start,
                    selection_end, selection_direction, view_mode, last_opened_at, updated_at
             FROM book_writing_resume
             WHERE profile_id = ?1 AND book_id = ?2",
        )
        .bind(profile_id)
        .bind(book_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn latest_resume_book_id(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<Option<String>, AppError> {
        let from_resume: Option<String> = sqlx::query_scalar(
            "SELECT r.book_id
             FROM book_writing_resume r
             JOIN books b ON b.id = r.book_id AND b.profile_id = r.profile_id AND b.deleted_at IS NULL
             WHERE r.profile_id = ?1
             ORDER BY r.last_opened_at DESC, r.book_id
             LIMIT 1",
        )
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        if from_resume.is_some() {
            return Ok(from_resume);
        }
        Ok(sqlx::query_scalar(
            "SELECT id FROM books
             WHERE profile_id = ?1 AND deleted_at IS NULL
             ORDER BY updated_at DESC, title COLLATE NOCASE ASC, id ASC
             LIMIT 1",
        )
        .bind(profile_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn book_summary_for_resume(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
    ) -> Result<Option<(String, String, String)>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, title, updated_at
             FROM books
             WHERE profile_id = ?1 AND id = ?2 AND deleted_at IS NULL",
        )
        .bind(profile_id)
        .bind(book_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn first_active_chapter(
        conn: &mut SqliteConnection,
        book_id: &str,
    ) -> Result<Option<(String, String)>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, title FROM chapters
             WHERE book_id = ?1 AND deleted_at IS NULL
             ORDER BY position ASC, id ASC
             LIMIT 1",
        )
        .bind(book_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn active_chapter_title(
        conn: &mut SqliteConnection,
        book_id: &str,
        chapter_id: &str,
    ) -> Result<Option<String>, AppError> {
        Ok(sqlx::query_scalar(
            "SELECT title FROM chapters
             WHERE book_id = ?1 AND id = ?2 AND deleted_at IS NULL",
        )
        .bind(book_id)
        .bind(chapter_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn get_panel_preferences_row(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<Option<(bool, i64, String, String, String, String)>, AppError> {
        Ok(sqlx::query_as(
            "SELECT is_open_by_default, panel_width, density, shortcut, secondary_fields_json, updated_at
             FROM codex_panel_preferences
             WHERE profile_id = ?1",
        )
        .bind(profile_id)
        .fetch_optional(conn)
        .await?)
    }

    pub async fn upsert_panel_preferences(
        conn: &mut SqliteConnection,
        profile_id: &str,
        is_open_by_default: bool,
        panel_width: i64,
        density: &str,
        shortcut: &str,
        secondary_fields_json: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            "INSERT INTO codex_panel_preferences (
               profile_id, is_open_by_default, panel_width, density, shortcut, secondary_fields_json, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
             ON CONFLICT(profile_id) DO UPDATE SET
               is_open_by_default = excluded.is_open_by_default,
               panel_width = excluded.panel_width,
               density = excluded.density,
               shortcut = excluded.shortcut,
               secondary_fields_json = excluded.secondary_fields_json,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
        )
        .bind(profile_id)
        .bind(is_open_by_default)
        .bind(panel_width)
        .bind(density)
        .bind(shortcut)
        .bind(secondary_fields_json)
        .execute(conn)
        .await?;
        Ok(())
    }
}
