use super::CodexRepository;
use crate::domain::codex::{CodexScope, CodexSheetDraft};
use crate::error::AppError;
use sqlx::SqliteConnection;

impl CodexRepository {
    pub async fn list_drafts(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<CodexSheetDraft>, AppError> {
        let rows = sqlx::query_as::<_, CodexSheetDraft>(
            "SELECT * FROM codex_sheet_drafts
             WHERE profile_id = ?
               AND book_id IS ?
               AND series_id IS ?
               AND universe_id IS ?
               AND completed_entity_id IS NULL
             ORDER BY updated_at DESC, id DESC",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.series_id)
        .bind(&scope.universe_id)
        .fetch_all(&mut *conn)
        .await?;
        Ok(rows)
    }

    pub async fn get_draft(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        draft_id: &str,
    ) -> Result<Option<CodexSheetDraft>, AppError> {
        let row = sqlx::query_as::<_, CodexSheetDraft>(
            "SELECT * FROM codex_sheet_drafts
             WHERE id = ?
               AND profile_id = ?
               AND book_id IS ?
               AND series_id IS ?
               AND universe_id IS ?",
        )
        .bind(draft_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.series_id)
        .bind(&scope.universe_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(row)
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn upsert_draft(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        id: &str,
        kind: &str,
        entity_type_id: Option<&str>,
        template_id: Option<&str>,
        template_snapshot_json: &str,
        payload_json: &str,
        step_key: &str,
    ) -> Result<CodexSheetDraft, AppError> {
        let draft = sqlx::query_as::<_, CodexSheetDraft>(
            r#"
            INSERT INTO codex_sheet_drafts (
                id, profile_id, book_id, series_id, universe_id,
                kind, entity_type_id, template_id,
                template_snapshot_json, payload_json, step_key,
                completed_entity_id, created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?,
                ?, ?, ?,
                ?, ?, ?,
                NULL, datetime('now'), datetime('now')
            )
            ON CONFLICT(id) DO UPDATE SET
                kind = excluded.kind,
                entity_type_id = excluded.entity_type_id,
                template_id = excluded.template_id,
                template_snapshot_json = excluded.template_snapshot_json,
                payload_json = excluded.payload_json,
                step_key = excluded.step_key,
                updated_at = datetime('now')
            WHERE codex_sheet_drafts.profile_id = excluded.profile_id
              AND codex_sheet_drafts.book_id IS excluded.book_id
              AND codex_sheet_drafts.series_id IS excluded.series_id
              AND codex_sheet_drafts.universe_id IS excluded.universe_id
              AND codex_sheet_drafts.completed_entity_id IS NULL
            RETURNING *
            "#,
        )
        .bind(id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.series_id)
        .bind(&scope.universe_id)
        .bind(kind)
        .bind(entity_type_id)
        .bind(template_id)
        .bind(template_snapshot_json)
        .bind(payload_json)
        .bind(step_key)
        .fetch_optional(&mut *conn)
        .await?
        .ok_or_else(|| {
            AppError::Validation("Não foi possível atualizar este rascunho no escopo ativo.".into())
        })?;
        Ok(draft)
    }

    pub async fn delete_draft(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        draft_id: &str,
    ) -> Result<Option<CodexSheetDraft>, AppError> {
        let removed = sqlx::query_as::<_, CodexSheetDraft>(
            "DELETE FROM codex_sheet_drafts
             WHERE id = ?
               AND profile_id = ?
               AND book_id IS ?
               AND series_id IS ?
               AND universe_id IS ?
             RETURNING *",
        )
        .bind(draft_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.series_id)
        .bind(&scope.universe_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(removed)
    }

    pub async fn mark_draft_completed(
        conn: &mut SqliteConnection,
        draft_id: &str,
        entity_id: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE codex_sheet_drafts
             SET completed_entity_id = ?, updated_at = datetime('now')
             WHERE id = ?",
        )
        .bind(entity_id)
        .bind(draft_id)
        .execute(&mut *conn)
        .await?;
        Ok(())
    }
}
