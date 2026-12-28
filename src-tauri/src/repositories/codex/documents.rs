use super::CodexRepository;
use crate::domain::codex::{
    CodexDocument, CodexDocumentVersion, CodexDocumentVersionSummary, CodexScope,
};
use crate::error::AppError;
use sqlx::SqliteConnection;
use uuid::Uuid;

impl CodexRepository {
    pub async fn verify_document_field_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        entity_id: &str,
        field_id: &str,
    ) -> Result<String, AppError> {
        let row: Option<(String, String)> = sqlx::query_as(
            "SELECT f.label, f.field_type FROM codex_fields f \
             JOIN codex_categories c ON c.id = f.category_id \
             JOIN codex_entities e ON e.id = c.entity_id \
             WHERE f.id = ?1 AND e.id = ?2 AND e.profile_id = ?3 \
               AND f.deleted_at IS NULL AND c.deleted_at IS NULL AND e.deleted_at IS NULL \
               AND ((?4 IS NOT NULL AND e.book_id = ?4) OR (?5 IS NOT NULL AND e.universe_id = ?5) OR e.series_id = ?6)",
        )
        .bind(field_id)
        .bind(entity_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_optional(&mut *conn)
        .await?;
        let (label, field_type) =
            row.ok_or_else(|| AppError::NotFound("Campo narrativo não encontrado".into()))?;
        if field_type != "document" {
            return Err(AppError::Validation(
                "O campo selecionado não é um documento narrativo".into(),
            ));
        }
        Ok(label)
    }

    pub async fn find_document_by_field_in(
        conn: &mut SqliteConnection,
        field_id: &str,
    ) -> Result<Option<CodexDocument>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, field_id, entity_id, title, content_json, content_revision, \
             track_changes_enabled, created_at, updated_at, deleted_at \
             FROM codex_documents WHERE field_id = ?1 AND deleted_at IS NULL",
        )
        .bind(field_id)
        .fetch_optional(&mut *conn)
        .await?)
    }

    pub async fn find_scoped_document_in(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        document_id: &str,
    ) -> Result<Option<CodexDocument>, AppError> {
        Ok(sqlx::query_as(
            "SELECT d.id, d.field_id, d.entity_id, d.title, d.content_json, d.content_revision, \
             d.track_changes_enabled, d.created_at, d.updated_at, d.deleted_at \
             FROM codex_documents d \
             JOIN codex_entities e ON e.id = d.entity_id \
             WHERE d.id = ?1 AND d.deleted_at IS NULL AND e.deleted_at IS NULL \
               AND e.profile_id = ?2 \
               AND ((?3 IS NOT NULL AND e.book_id = ?3) OR (?4 IS NOT NULL AND e.universe_id = ?4) OR e.series_id = ?5)",
        )
        .bind(document_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_optional(&mut *conn)
        .await?)
    }

    pub async fn create_document_in(
        conn: &mut SqliteConnection,
        entity_id: &str,
        field_id: &str,
        title: &str,
        initial_content: &str,
    ) -> Result<CodexDocument, AppError> {
        let id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO codex_documents \
             (id, field_id, entity_id, title, content_json, content_revision, track_changes_enabled, \
              next_version_number, created_at, updated_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, 1, 1, 1, datetime('now'), datetime('now'))",
        )
        .bind(&id)
        .bind(field_id)
        .bind(entity_id)
        .bind(title)
        .bind(initial_content)
        .execute(&mut *conn)
        .await?;
        Ok(sqlx::query_as(
            "SELECT id, field_id, entity_id, title, content_json, content_revision, \
             track_changes_enabled, created_at, updated_at, deleted_at \
             FROM codex_documents WHERE id = ?1",
        )
        .bind(&id)
        .fetch_one(&mut *conn)
        .await?)
    }

    pub async fn save_document_in(
        conn: &mut SqliteConnection,
        document_id: &str,
        expected_revision: i64,
        title: &str,
        content_json: &str,
    ) -> Result<Option<CodexDocument>, AppError> {
        let res = sqlx::query(
            "UPDATE codex_documents \
             SET title = ?1, content_json = ?2, content_revision = content_revision + 1, \
                 updated_at = datetime('now') \
             WHERE id = ?3 AND content_revision = ?4 AND deleted_at IS NULL",
        )
        .bind(title)
        .bind(content_json)
        .bind(document_id)
        .bind(expected_revision)
        .execute(&mut *conn)
        .await?;
        if res.rows_affected() == 0 {
            return Ok(None);
        }
        Ok(sqlx::query_as(
            "SELECT id, field_id, entity_id, title, content_json, content_revision, \
             track_changes_enabled, created_at, updated_at, deleted_at \
             FROM codex_documents WHERE id = ?1",
        )
        .bind(document_id)
        .fetch_optional(&mut *conn)
        .await?)
    }

    pub async fn set_document_track_in(
        conn: &mut SqliteConnection,
        document_id: &str,
        enabled: bool,
    ) -> Result<CodexDocument, AppError> {
        sqlx::query(
            "UPDATE codex_documents SET track_changes_enabled = ?1, updated_at = datetime('now') \
             WHERE id = ?2 AND deleted_at IS NULL",
        )
        .bind(if enabled { 1 } else { 0 })
        .bind(document_id)
        .execute(&mut *conn)
        .await?;
        Ok(sqlx::query_as(
            "SELECT id, field_id, entity_id, title, content_json, content_revision, \
             track_changes_enabled, created_at, updated_at, deleted_at \
             FROM codex_documents WHERE id = ?1",
        )
        .bind(document_id)
        .fetch_one(&mut *conn)
        .await?)
    }

    pub async fn create_document_version_in(
        conn: &mut SqliteConnection,
        doc: &CodexDocument,
        description: Option<&str>,
        word_count: i64,
    ) -> Result<CodexDocumentVersion, AppError> {
        let (version_number,): (i64,) = sqlx::query_as(
            "UPDATE codex_documents SET next_version_number = next_version_number + 1 \
             WHERE id = ?1 RETURNING next_version_number - 1",
        )
        .bind(&doc.id)
        .fetch_one(&mut *conn)
        .await?;
        let id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO codex_document_versions \
             (id, document_id, version_number, title, content_json, word_count, description, created_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'))",
        )
        .bind(&id)
        .bind(&doc.id)
        .bind(version_number)
        .bind(&doc.title)
        .bind(&doc.content_json)
        .bind(word_count)
        .bind(description)
        .execute(&mut *conn)
        .await?;
        Ok(sqlx::query_as(
            "SELECT id, document_id, version_number, title, content_json, word_count, description, created_at \
             FROM codex_document_versions WHERE id = ?1",
        )
        .bind(&id)
        .fetch_one(&mut *conn)
        .await?)
    }

    pub async fn list_document_versions_in(
        conn: &mut SqliteConnection,
        document_id: &str,
    ) -> Result<Vec<CodexDocumentVersionSummary>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, document_id, version_number, title, word_count, description, created_at \
             FROM codex_document_versions WHERE document_id = ?1 ORDER BY version_number DESC",
        )
        .bind(document_id)
        .fetch_all(&mut *conn)
        .await?)
    }

    pub async fn find_document_version_in(
        conn: &mut SqliteConnection,
        version_id: &str,
    ) -> Result<Option<CodexDocumentVersion>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, document_id, version_number, title, content_json, word_count, description, created_at \
             FROM codex_document_versions WHERE id = ?1",
        )
        .bind(version_id)
        .fetch_optional(&mut *conn)
        .await?)
    }

    pub async fn latest_document_version_in(
        conn: &mut SqliteConnection,
        document_id: &str,
    ) -> Result<Option<CodexDocumentVersion>, AppError> {
        Ok(sqlx::query_as(
            "SELECT id, document_id, version_number, title, content_json, word_count, description, created_at \
             FROM codex_document_versions WHERE document_id = ?1 ORDER BY version_number DESC LIMIT 1",
        )
        .bind(document_id)
        .fetch_optional(&mut *conn)
        .await?)
    }

    pub async fn document_version_seconds_in(
        conn: &mut SqliteConnection,
        version_id: &str,
    ) -> Result<i64, AppError> {
        let (seconds,): (i64,) = sqlx::query_as(
            "SELECT CAST((julianday('now') - julianday(created_at)) * 86400 AS INTEGER) \
             FROM codex_document_versions WHERE id = ?1",
        )
        .bind(version_id)
        .fetch_one(&mut *conn)
        .await?;
        Ok(seconds.max(0))
    }

    pub async fn delete_document_version_in(
        conn: &mut SqliteConnection,
        version_id: &str,
    ) -> Result<bool, AppError> {
        let res = sqlx::query("DELETE FROM codex_document_versions WHERE id = ?1")
            .bind(version_id)
            .execute(&mut *conn)
            .await?;
        Ok(res.rows_affected() > 0)
    }
}
