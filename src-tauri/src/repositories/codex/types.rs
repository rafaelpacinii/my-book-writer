use super::CodexRepository;
use crate::domain::codex::*;
use crate::error::AppError;
use sqlx::SqliteConnection;

impl CodexRepository {
    pub async fn entity_types(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<Vec<CodexEntityType>, AppError> {
        Ok(sqlx::query_as(
            "SELECT t.*, (SELECT COUNT(*) FROM codex_entities e
             WHERE e.profile_id=t.profile_id AND e.deleted_at IS NULL AND e.entity_type_id=t.id) AS usage_count
             FROM codex_entity_types t WHERE t.profile_id=? AND t.deleted_at IS NULL ORDER BY position, name, id",
        )
        .bind(profile_id)
        .fetch_all(conn)
        .await?)
    }

    pub async fn entity_type(
        conn: &mut SqliteConnection,
        profile_id: &str,
        id: &str,
    ) -> Result<CodexEntityType, AppError> {
        sqlx::query_as(
            "SELECT * FROM codex_entity_types WHERE id=? AND profile_id=? AND deleted_at IS NULL",
        )
        .bind(id)
        .bind(profile_id)
        .fetch_optional(conn)
        .await?
        .ok_or_else(|| AppError::NotFound("Tipo de ficha não encontrado".into()))
    }

    pub async fn entity_type_by_slug(
        conn: &mut SqliteConnection,
        profile_id: &str,
        slug: &str,
    ) -> Result<Option<CodexEntityType>, AppError> {
        Ok(sqlx::query_as(
            "SELECT * FROM codex_entity_types WHERE profile_id=? AND slug=? AND deleted_at IS NULL",
        )
        .bind(profile_id)
        .bind(slug)
        .fetch_optional(conn)
        .await?)
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn insert_entity_type(
        conn: &mut SqliteConnection,
        id: &str,
        profile_id: &str,
        slug: &str,
        name: &str,
        plural_name: &str,
        family: CodexKind,
        icon: &str,
        can_be_pov: bool,
        can_be_location: bool,
        default_template_id: Option<&str>,
        is_system: bool,
        position: i64,
    ) -> Result<(), AppError> {
        sqlx::query(
            "INSERT INTO codex_entity_types (id,profile_id,slug,name,plural_name,family,icon,can_be_pov,can_be_location,default_template_id,is_system,position,created_at,updated_at)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now'))",
        )
        .bind(id)
        .bind(profile_id)
        .bind(slug)
        .bind(name)
        .bind(plural_name)
        .bind(family.as_str())
        .bind(icon)
        .bind(can_be_pov)
        .bind(can_be_location)
        .bind(default_template_id)
        .bind(is_system)
        .bind(position)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn update_entity_type(
        conn: &mut SqliteConnection,
        item: &CodexEntityType,
    ) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE codex_entity_types SET name=?,plural_name=?,icon=?,can_be_pov=?,can_be_location=?,default_template_id=?,updated_at=datetime('now') WHERE id=?",
        )
        .bind(&item.name)
        .bind(&item.plural_name)
        .bind(&item.icon)
        .bind(item.can_be_pov)
        .bind(item.can_be_location)
        .bind(&item.default_template_id)
        .bind(&item.id)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn count_entities_using_type(
        conn: &mut SqliteConnection,
        profile_id: &str,
        type_id: &str,
    ) -> Result<i64, AppError> {
        let row: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM codex_entities WHERE profile_id=? AND entity_type_id=? AND deleted_at IS NULL",
        )
        .bind(profile_id)
        .bind(type_id)
        .fetch_one(conn)
        .await?;
        Ok(row.0)
    }

    pub async fn remap_entities_type(
        conn: &mut SqliteConnection,
        profile_id: &str,
        from_type_id: &str,
        to_type_id: &str,
        to_family: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE codex_entities SET entity_type_id=?,kind=?,updated_at=datetime('now') WHERE profile_id=? AND entity_type_id=? AND deleted_at IS NULL",
        )
        .bind(to_type_id)
        .bind(to_family)
        .bind(profile_id)
        .bind(from_type_id)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn delete_entity_type(conn: &mut SqliteConnection, id: &str) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE codex_entity_types SET deleted_at=datetime('now'),updated_at=datetime('now') WHERE id=?",
        )
        .bind(id)
        .execute(conn)
        .await?;
        Ok(())
    }

    pub async fn next_entity_type_position(
        conn: &mut SqliteConnection,
        profile_id: &str,
    ) -> Result<i64, AppError> {
        let row: (i64,) = sqlx::query_as(
            "SELECT COALESCE(MAX(position),-1)+1 FROM codex_entity_types WHERE profile_id=? AND deleted_at IS NULL",
        )
        .bind(profile_id)
        .fetch_one(conn)
        .await?;
        Ok(row.0)
    }

    pub async fn set_entity_favorite(
        conn: &mut SqliteConnection,
        id: &str,
        is_favorite: bool,
    ) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE codex_entities SET is_favorite=?,updated_at=datetime('now') WHERE id=?",
        )
        .bind(is_favorite)
        .bind(id)
        .execute(conn)
        .await?;
        Ok(())
    }
}
