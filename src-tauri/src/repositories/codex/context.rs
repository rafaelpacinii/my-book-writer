use super::CodexRepository;
use crate::domain::codex::*;
use crate::error::AppError;
use sqlx::{FromRow, SqliteConnection};
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct OwnerBookRow {
    pub id: String,
    pub title: String,
    pub series_id: Option<String>,
    pub series_volume: Option<i64>,
    pub is_archived: bool,
}

#[derive(Debug, Clone, FromRow)]
pub struct OwnerSeriesRow {
    pub id: String,
    pub name: String,
    pub position: i64,
    pub is_archived: bool,
}

#[derive(Debug, Clone, FromRow)]
pub struct EntityWorkLinkRow {
    pub entity_id: String,
    pub book_id: Option<String>,
    pub series_id: Option<String>,
}

#[derive(Debug, Clone, FromRow)]
pub struct EntityFieldPreviewRow {
    pub entity_id: String,
    pub field_type: String,
    pub value_json: String,
}

impl CodexRepository {
    pub async fn project_ref(
        conn: &mut SqliteConnection,
        input: &CodexScopeInput,
    ) -> Result<CodexProjectRef, AppError> {
        let (kind, id) = match (&input.book_id, &input.series_id, &input.universe_id) {
            (Some(id), None, None) => ("book", id.as_str()),
            (None, Some(id), None) => ("series", id.as_str()),
            (None, None, Some(id)) => ("universe", id.as_str()),
            _ => {
                return Err(AppError::Validation(
                    "Escolha apenas um livro, série ou universo.".into(),
                ))
            }
        };
        let row: Option<(String, bool)> = sqlx::query_as(
            "SELECT title, deleted_at IS NOT NULL FROM books
             WHERE ?1 = 'book' AND id = ?2 AND profile_id = ?3
             UNION ALL
             SELECT name, deleted_at IS NOT NULL FROM book_series
             WHERE ?1 = 'series' AND id = ?2 AND profile_id = ?3
             UNION ALL
             SELECT name, deleted_at IS NOT NULL FROM universes
             WHERE ?1 = 'universe' AND id = ?2 AND profile_id = ?3",
        )
        .bind(kind)
        .bind(id)
        .bind(&input.profile_id)
        .fetch_optional(conn)
        .await?;
        let (name, is_archived) =
            row.ok_or_else(|| AppError::NotFound("Projeto não encontrado neste perfil".into()))?;
        Ok(CodexProjectRef {
            kind: kind.to_string(),
            id: id.to_string(),
            name,
            is_archived,
        })
    }

    pub async fn owner_label(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<String, AppError> {
        let label: Option<String> = if let Some(ref uid) = scope.universe_id {
            sqlx::query_scalar("SELECT name FROM universes WHERE id = ?1 AND profile_id = ?2")
                .bind(uid)
                .bind(&scope.profile_id)
                .fetch_optional(conn)
                .await?
        } else if let Some(ref sid) = scope.series_id {
            sqlx::query_scalar("SELECT name FROM book_series WHERE id = ?1 AND profile_id = ?2")
                .bind(sid)
                .bind(&scope.profile_id)
                .fetch_optional(conn)
                .await?
        } else if let Some(ref bid) = scope.book_id {
            sqlx::query_scalar("SELECT title FROM books WHERE id = ?1 AND profile_id = ?2")
                .bind(bid)
                .bind(&scope.profile_id)
                .fetch_optional(conn)
                .await?
        } else {
            None
        };
        Ok(label.unwrap_or_else(|| "Códice".to_string()))
    }

    pub async fn owner_series(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<OwnerSeriesRow>, AppError> {
        if let Some(ref uid) = scope.universe_id {
            Ok(sqlx::query_as(
                "SELECT id, name, position, deleted_at IS NOT NULL AS is_archived
                 FROM book_series
                 WHERE profile_id = ?1 AND universe_id = ?2 AND deleted_at IS NULL
                 ORDER BY position, name, id",
            )
            .bind(&scope.profile_id)
            .bind(uid)
            .fetch_all(conn)
            .await?)
        } else if let Some(ref sid) = scope.series_id {
            Ok(sqlx::query_as(
                "SELECT id, name, position, deleted_at IS NOT NULL AS is_archived
                 FROM book_series
                 WHERE profile_id = ?1 AND id = ?2",
            )
            .bind(&scope.profile_id)
            .bind(sid)
            .fetch_all(conn)
            .await?)
        } else {
            Ok(Vec::new())
        }
    }

    pub async fn owner_books(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<OwnerBookRow>, AppError> {
        if let Some(ref uid) = scope.universe_id {
            Ok(sqlx::query_as(
                "SELECT b.id, b.title,
                        CASE WHEN s.id IS NOT NULL THEN s.id ELSE NULL END AS series_id,
                        b.series_volume,
                        b.deleted_at IS NOT NULL AS is_archived
                 FROM books b
                 JOIN codex_book_owners o ON o.id = b.id
                 LEFT JOIN book_series s ON s.id = b.series_id AND s.profile_id = b.profile_id AND s.deleted_at IS NULL AND s.universe_id = ?2
                 WHERE b.profile_id = ?1 AND o.universe_id = ?2 AND b.deleted_at IS NULL
                 ORDER BY COALESCE(s.position, 999999), COALESCE(b.series_volume, 999999), b.position, b.title, b.id",
            )
            .bind(&scope.profile_id)
            .bind(uid)
            .fetch_all(conn)
            .await?)
        } else if let Some(ref sid) = scope.series_id {
            Ok(sqlx::query_as(
                "SELECT b.id, b.title, b.series_id, b.series_volume,
                        b.deleted_at IS NOT NULL AS is_archived
                 FROM books b
                 WHERE b.profile_id = ?1 AND b.series_id = ?2 AND b.deleted_at IS NULL
                 ORDER BY COALESCE(b.series_volume, 999999), b.position, b.title, b.id",
            )
            .bind(&scope.profile_id)
            .bind(sid)
            .fetch_all(conn)
            .await?)
        } else if let Some(ref bid) = scope.book_id {
            Ok(sqlx::query_as(
                "SELECT id, title, NULL AS series_id, NULL AS series_volume,
                        deleted_at IS NOT NULL AS is_archived
                 FROM books
                 WHERE profile_id = ?1 AND id = ?2",
            )
            .bind(&scope.profile_id)
            .bind(bid)
            .fetch_all(conn)
            .await?)
        } else {
            Ok(Vec::new())
        }
    }

    pub async fn active_chapter_for_book(
        conn: &mut SqliteConnection,
        profile_id: &str,
        book_id: &str,
        chapter_id: &str,
    ) -> Result<Option<CodexActiveChapter>, AppError> {
        let row: Option<(String, String, i64)> = sqlx::query_as(
            "SELECT c.id, c.title, c.position
             FROM chapters c
             JOIN books b ON b.id = c.book_id
             WHERE c.id = ?1 AND c.book_id = ?2 AND b.profile_id = ?3
               AND c.deleted_at IS NULL AND b.deleted_at IS NULL",
        )
        .bind(chapter_id)
        .bind(book_id)
        .bind(profile_id)
        .fetch_optional(conn)
        .await?;
        Ok(row.map(|(id, title, position)| CodexActiveChapter {
            id,
            title,
            position,
        }))
    }

    pub async fn owner_explicit_work_links(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<EntityWorkLinkRow>, AppError> {
        Ok(sqlx::query_as(
            "SELECT w.entity_id, w.book_id, w.series_id
             FROM codex_entity_work_links w
             JOIN codex_entities e ON e.id = w.entity_id
             WHERE w.profile_id = ?1 AND e.profile_id = ?1
               AND e.deleted_at IS NULL
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_all(conn)
        .await?)
    }

    /// Consulta agrupada de vínculos narrativos reais por livro.
    /// Nunca usa origin_book_id/origin_series_id como aparição automática.
    pub async fn owner_narrative_book_links(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<(String, String)>, AppError> {
        Ok(sqlx::query_as(
            "SELECT DISTINCT e.id AS entity_id, c.book_id AS book_id
             FROM chapter_codex_links l
             JOIN codex_entities e ON e.id = l.entity_id
             JOIN chapters c ON c.id = l.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = e.profile_id
             WHERE e.profile_id = ?1 AND e.deleted_at IS NULL
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4
             UNION
             SELECT DISTINCT e.id, c.book_id
             FROM chapter_plot_metadata p
             JOIN codex_entities e ON e.id = p.pov_entity_id
             JOIN chapters c ON c.id = p.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = e.profile_id
             WHERE e.profile_id = ?1 AND e.deleted_at IS NULL
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4
             UNION
             SELECT DISTINCT e.id, c.book_id
             FROM chapter_plot_metadata p
             JOIN codex_entities e ON e.id = p.location_entity_id
             JOIN chapters c ON c.id = p.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = e.profile_id
             WHERE e.profile_id = ?1 AND e.deleted_at IS NULL
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4
             UNION
             SELECT DISTINCT e.id, c.book_id
             FROM timeline_events t
             JOIN json_each(t.entity_ids_json) je
             JOIN codex_entities e ON e.id = je.value
             JOIN chapters c ON c.id = t.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = e.profile_id
             WHERE t.deleted_at IS NULL AND t.profile_id = ?1
               AND e.profile_id = ?1 AND e.deleted_at IS NULL
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_all(conn)
        .await?)
    }

    pub async fn chapter_linked_entity_ids(
        conn: &mut SqliteConnection,
        profile_id: &str,
        chapter_id: &str,
    ) -> Result<Vec<String>, AppError> {
        Ok(sqlx::query_scalar(
            "SELECT DISTINCT e.id
             FROM chapter_codex_links l
             JOIN codex_entities e ON e.id = l.entity_id
             WHERE l.chapter_id = ?1 AND e.profile_id = ?2 AND e.deleted_at IS NULL
             UNION
             SELECT DISTINCT e.id
             FROM chapter_plot_metadata p
             JOIN codex_entities e ON e.id = p.pov_entity_id
             WHERE p.chapter_id = ?1 AND e.profile_id = ?2 AND e.deleted_at IS NULL
             UNION
             SELECT DISTINCT e.id
             FROM chapter_plot_metadata p
             JOIN codex_entities e ON e.id = p.location_entity_id
             WHERE p.chapter_id = ?1 AND e.profile_id = ?2 AND e.deleted_at IS NULL
             UNION
             SELECT DISTINCT e.id
             FROM timeline_events t
             JOIN json_each(t.entity_ids_json) je
             JOIN codex_entities e ON e.id = je.value
             WHERE t.chapter_id = ?1 AND t.deleted_at IS NULL AND t.profile_id = ?2
               AND e.profile_id = ?2 AND e.deleted_at IS NULL",
        )
        .bind(chapter_id)
        .bind(profile_id)
        .fetch_all(conn)
        .await?)
    }

    /// Carrega apenas campos textuais pesquisáveis (exclui `document` e `reference`).
    pub async fn owner_searchable_fields(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<EntityFieldPreviewRow>, AppError> {
        Ok(sqlx::query_as(
            "SELECT c.entity_id, f.field_type, substr(f.value_json, 1, 2000) AS value_json
             FROM codex_fields f
             JOIN codex_categories c ON c.id = f.category_id AND c.deleted_at IS NULL
             JOIN codex_entities e ON e.id = c.entity_id AND e.deleted_at IS NULL
             WHERE e.profile_id = ?1
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4
               AND f.deleted_at IS NULL
               AND f.field_type IN ('short_text', 'long_text', 'tags')
             ORDER BY c.entity_id, c.position, f.position",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_all(conn)
        .await?)
    }

    pub async fn owner_entity_views(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
    ) -> Result<Vec<CodexEntityView>, AppError> {
        Ok(sqlx::query_as(
            "SELECT v.profile_id, v.entity_id, v.last_viewed_at, v.view_count,
                    v.last_project_kind, v.last_project_id
             FROM codex_entity_views v
             JOIN codex_entities e ON e.id = v.entity_id AND e.deleted_at IS NULL
             WHERE v.profile_id = ?1
               AND e.book_id IS ?2 AND e.universe_id IS ?3 AND e.series_id IS ?4
             ORDER BY v.last_viewed_at DESC, v.entity_id",
        )
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.universe_id)
        .bind(&scope.series_id)
        .fetch_all(conn)
        .await?)
    }

    pub async fn entity_work_links(
        conn: &mut SqliteConnection,
        profile_id: &str,
        entity_id: &str,
    ) -> Result<(Vec<String>, Vec<String>, Vec<String>), AppError> {
        let explicit_books: Vec<String> = sqlx::query_scalar(
            "SELECT book_id FROM codex_entity_work_links
             WHERE profile_id = ?1 AND entity_id = ?2 AND book_id IS NOT NULL
             ORDER BY book_id",
        )
        .bind(profile_id)
        .bind(entity_id)
        .fetch_all(&mut *conn)
        .await?;
        let explicit_series: Vec<String> = sqlx::query_scalar(
            "SELECT series_id FROM codex_entity_work_links
             WHERE profile_id = ?1 AND entity_id = ?2 AND series_id IS NOT NULL
             ORDER BY series_id",
        )
        .bind(profile_id)
        .bind(entity_id)
        .fetch_all(&mut *conn)
        .await?;
        let narrative_books: Vec<String> = sqlx::query_scalar(
            "SELECT DISTINCT c.book_id
             FROM chapter_codex_links l
             JOIN chapters c ON c.id = l.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = ?1
             WHERE l.entity_id = ?2
             UNION
             SELECT DISTINCT c.book_id
             FROM chapter_plot_metadata p
             JOIN chapters c ON c.id = p.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = ?1
             WHERE p.pov_entity_id = ?2 OR p.location_entity_id = ?2
             UNION
             SELECT DISTINCT c.book_id
             FROM timeline_events t
             JOIN json_each(t.entity_ids_json) je
             JOIN chapters c ON c.id = t.chapter_id AND c.deleted_at IS NULL
             JOIN books b ON b.id = c.book_id AND b.deleted_at IS NULL AND b.profile_id = ?1
             WHERE t.deleted_at IS NULL AND t.profile_id = ?1 AND je.value = ?2
             ORDER BY 1",
        )
        .bind(profile_id)
        .bind(entity_id)
        .fetch_all(conn)
        .await?;
        Ok((explicit_books, explicit_series, narrative_books))
    }

    pub async fn replace_entity_work_links(
        conn: &mut SqliteConnection,
        profile_id: &str,
        entity_id: &str,
        book_ids: &[String],
        series_ids: &[String],
    ) -> Result<(), AppError> {
        sqlx::query("DELETE FROM codex_entity_work_links WHERE profile_id = ?1 AND entity_id = ?2")
            .bind(profile_id)
            .bind(entity_id)
            .execute(&mut *conn)
            .await?;
        for book_id in book_ids {
            sqlx::query(
                "INSERT INTO codex_entity_work_links (id, profile_id, entity_id, book_id, series_id, created_at)
                 VALUES (?1, ?2, ?3, ?4, NULL, datetime('now'))",
            )
            .bind(Uuid::now_v7().to_string())
            .bind(profile_id)
            .bind(entity_id)
            .bind(book_id)
            .execute(&mut *conn)
            .await?;
        }
        for series_id in series_ids {
            sqlx::query(
                "INSERT INTO codex_entity_work_links (id, profile_id, entity_id, book_id, series_id, created_at)
                 VALUES (?1, ?2, ?3, NULL, ?4, datetime('now'))",
            )
            .bind(Uuid::now_v7().to_string())
            .bind(profile_id)
            .bind(entity_id)
            .bind(series_id)
            .execute(&mut *conn)
            .await?;
        }
        Ok(())
    }

    pub async fn add_entity_work_link(
        conn: &mut SqliteConnection,
        profile_id: &str,
        entity_id: &str,
        book_id: Option<&str>,
        series_id: Option<&str>,
    ) -> Result<(), AppError> {
        sqlx::query(
            "INSERT OR IGNORE INTO codex_entity_work_links (id, profile_id, entity_id, book_id, series_id, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))",
        )
        .bind(Uuid::now_v7().to_string())
        .bind(profile_id)
        .bind(entity_id)
        .bind(book_id)
        .bind(series_id)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn record_entity_view(
        conn: &mut SqliteConnection,
        profile_id: &str,
        entity_id: &str,
        project_kind: Option<&str>,
        project_id: Option<&str>,
    ) -> Result<CodexEntityView, AppError> {
        sqlx::query(
            "INSERT INTO codex_entity_views (profile_id, entity_id, last_viewed_at, view_count, last_project_kind, last_project_id)
             VALUES (?1, ?2, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 1, ?3, ?4)
             ON CONFLICT(profile_id, entity_id) DO UPDATE SET
               last_viewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
               view_count = view_count + 1,
               last_project_kind = excluded.last_project_kind,
               last_project_id = excluded.last_project_id",
        )
        .bind(profile_id)
        .bind(entity_id)
        .bind(project_kind)
        .bind(project_id)
        .execute(&mut *conn)
        .await?;
        Ok(sqlx::query_as(
            "SELECT profile_id, entity_id, last_viewed_at, view_count, last_project_kind, last_project_id
             FROM codex_entity_views
             WHERE profile_id = ?1 AND entity_id = ?2",
        )
        .bind(profile_id)
        .bind(entity_id)
        .fetch_one(conn)
        .await?)
    }

    pub async fn link_entity_to_chapter(
        conn: &mut SqliteConnection,
        chapter_id: &str,
        entity_id: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            "INSERT OR IGNORE INTO chapter_plot_metadata (chapter_id, updated_at)
             VALUES (?1, datetime('now'))",
        )
        .bind(chapter_id)
        .execute(&mut *conn)
        .await?;
        sqlx::query(
            "INSERT OR IGNORE INTO chapter_codex_links (chapter_id, entity_id, link_role, created_at)
             VALUES (?1, ?2, 'appearance', datetime('now'))",
        )
        .bind(chapter_id)
        .bind(entity_id)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn chapter_belongs_to_owner(
        conn: &mut SqliteConnection,
        scope: &CodexScope,
        chapter_id: &str,
    ) -> Result<Option<String>, AppError> {
        let book_id: Option<String> = sqlx::query_scalar(
            "SELECT c.book_id
             FROM chapters c
             JOIN books b ON b.id = c.book_id
             LEFT JOIN codex_book_owners o ON o.id = b.id
             WHERE c.id = ?1 AND c.deleted_at IS NULL AND b.deleted_at IS NULL
               AND b.profile_id = ?2
               AND (
                 (?3 IS NOT NULL AND b.id = ?3)
                 OR (?4 IS NOT NULL AND o.series_id = ?4)
                 OR (?5 IS NOT NULL AND o.universe_id = ?5)
               )",
        )
        .bind(chapter_id)
        .bind(&scope.profile_id)
        .bind(&scope.book_id)
        .bind(&scope.series_id)
        .bind(&scope.universe_id)
        .fetch_optional(conn)
        .await?;
        Ok(book_id)
    }
}
