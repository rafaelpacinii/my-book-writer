use super::CodexRepository;
use crate::domain::codex::*;
use crate::error::AppError;
use sqlx::SqliteConnection;

impl CodexRepository {
    pub async fn profile(conn: &mut SqliteConnection, id: &str) -> Result<(), AppError> {
        let exists: bool =
            sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM local_profiles WHERE id = ?)")
                .bind(id)
                .fetch_one(conn)
                .await?;
        if !exists {
            return Err(AppError::NotFound("Perfil não encontrado".into()));
        }
        Ok(())
    }
    pub async fn scope(
        conn: &mut SqliteConnection,
        input: &CodexScopeInput,
    ) -> Result<CodexScope, AppError> {
        Self::profile(conn, &input.profile_id).await?;
        let (kind, id) = match (&input.book_id, &input.series_id, &input.universe_id) {
            (Some(id), None, None) => ("book", id),
            (None, Some(id), None) => ("series", id),
            (None, None, Some(id)) => ("universe", id),
            _ => {
                return Err(AppError::Validation(
                    "Escolha apenas um livro, série ou universo.".into(),
                ))
            }
        };
        if id.trim().is_empty() {
            return Err(AppError::Validation(
                "Identificador do Códice vazio.".into(),
            ));
        }
        let row: Option<(bool, Option<String>, Option<String>, Option<String>)> = sqlx::query_as(
            "SELECT b.deleted_at IS NOT NULL, o.universe_id, o.series_id, o.source_series
             FROM books b LEFT JOIN codex_book_owners o ON o.id=b.id
             WHERE ?1='book' AND b.id=?2 AND b.profile_id=?3
             UNION ALL SELECT s.deleted_at IS NOT NULL, u.id,
               CASE WHEN u.id IS NULL THEN s.id END, s.id FROM book_series s
             LEFT JOIN universes u ON u.id=s.universe_id AND u.profile_id=s.profile_id
                  AND u.deleted_at IS NULL AND s.deleted_at IS NULL
             WHERE ?1='series' AND s.id=?2 AND s.profile_id=?3
             UNION ALL SELECT deleted_at IS NOT NULL, id, NULL, NULL FROM universes
             WHERE ?1='universe' AND id=?2 AND profile_id=?3",
        )
        .bind(kind)
        .bind(id)
        .bind(&input.profile_id)
        .fetch_optional(conn)
        .await?;
        let (is_archived, universe_id, series_id, origin_series_id) =
            row.ok_or_else(|| AppError::NotFound("Projeto não encontrado neste perfil".into()))?;
        Ok(CodexScope {
            profile_id: input.profile_id.clone(),
            book_id: if universe_id.is_none() && series_id.is_none() {
                input.book_id.clone()
            } else {
                None
            },
            origin_book_id: input.book_id.clone(),
            origin_series_id,
            universe_id,
            series_id,
            is_archived,
        })
    }

    pub async fn contexts(
        conn: &mut SqliteConnection,
        profile: &str,
    ) -> Result<Vec<CodexContext>, AppError> {
        Self::profile(conn, profile).await?;
        Ok(sqlx::query_as::<_, CodexContext>(
            "WITH owners(id,name,kind,is_archived) AS (
             SELECT id,name,'universe',deleted_at IS NOT NULL FROM universes WHERE profile_id=?1
             UNION ALL SELECT id,name,'series',deleted_at IS NOT NULL FROM book_series s
             WHERE profile_id=?1 AND (deleted_at IS NOT NULL OR NOT EXISTS(
             SELECT 1 FROM universes u WHERE u.id=s.universe_id AND u.profile_id=?1 AND u.deleted_at IS NULL))
             UNION ALL SELECT id,title,'book',deleted_at IS NOT NULL FROM books b
             WHERE profile_id=?1 AND NOT EXISTS (SELECT 1 FROM codex_book_owners o WHERE o.id=b.id
             AND (o.universe_id IS NOT NULL OR o.series_id IS NOT NULL)))
             SELECT * FROM owners o WHERE NOT is_archived OR EXISTS (
             SELECT 1 FROM codex_entities e WHERE e.deleted_at IS NULL AND e.profile_id=?1 AND
             CASE o.kind WHEN 'series' THEN e.series_id WHEN 'book' THEN e.book_id ELSE e.universe_id END=o.id
             UNION ALL SELECT 1 FROM timeline_events t WHERE t.deleted_at IS NULL AND t.profile_id=?1 AND
             CASE o.kind WHEN 'series' THEN t.series_id WHEN 'book' THEN t.book_id ELSE t.universe_id END=o.id)
             ORDER BY is_archived, name, id")
            .bind(profile).fetch_all(conn).await?)
    }
}
