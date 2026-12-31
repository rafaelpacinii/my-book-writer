use crate::domain::image_asset::{AssetReference, ImageAsset};
use crate::error::AppError;
use sqlx::{SqliteConnection, SqlitePool};

pub struct ImageAssetRepository<'a> {
    pool: &'a SqlitePool,
}

impl<'a> ImageAssetRepository<'a> {
    pub fn new(pool: &'a SqlitePool) -> Self {
        Self { pool }
    }

    /// Registra os metadados da imagem de livro (compatível com C05).
    #[allow(clippy::too_many_arguments)]
    pub async fn create(
        &self,
        id: &str,
        profile_id: &str,
        book_id: &str,
        original_filename: &str,
        storage_key: &str,
        mime_type: &str,
        width_px: i64,
        height_px: i64,
        orientation: i64,
        byte_size: i64,
        sha256: &str,
    ) -> Result<ImageAsset, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let asset = sqlx::query_as::<_, ImageAsset>(
            r#"
            INSERT INTO image_assets (
                id, profile_id, book_id,
                asset_kind, owner_kind, owner_id, status, orientation,
                original_filename, storage_key, mime_type,
                width_px, height_px, byte_size, sha256,
                created_at, updated_at
            ) VALUES (
                ?, ?, ?,
                'cover', 'book', ?, 'active', ?,
                ?, ?, ?,
                ?, ?, ?, ?,
                datetime('now'), datetime('now')
            )
            RETURNING *
            "#,
        )
        .bind(id)
        .bind(profile_id)
        .bind(book_id)
        .bind(book_id)
        .bind(orientation)
        .bind(original_filename)
        .bind(storage_key)
        .bind(mime_type)
        .bind(width_px)
        .bind(height_px)
        .bind(byte_size)
        .bind(sha256)
        .fetch_one(&mut *tx)
        .await?;

        sqlx::query(
            "INSERT OR IGNORE INTO asset_references (
                id, profile_id, asset_id, owner_kind, owner_id, role, created_at
            ) VALUES (?, ?, ?, 'book', ?, 'cover', datetime('now'))",
        )
        .bind(format!("ref-book-{id}"))
        .bind(profile_id)
        .bind(id)
        .bind(book_id)
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;
        Ok(asset)
    }

    pub async fn find_book_profile(&self, book_id: &str) -> Result<String, AppError> {
        sqlx::query_scalar("SELECT profile_id FROM books WHERE id = ? AND deleted_at IS NULL")
            .bind(book_id)
            .fetch_optional(self.pool)
            .await?
            .ok_or_else(|| AppError::NotFound("Livro não encontrado.".into()))
    }

    /// Lista todas as imagens ativas pertencentes a um livro.
    pub async fn list_by_book(&self, book_id: &str) -> Result<Vec<ImageAsset>, AppError> {
        let assets = sqlx::query_as::<_, ImageAsset>(
            "SELECT * FROM image_assets
             WHERE book_id = ? AND status = 'active'
             ORDER BY created_at DESC",
        )
        .bind(book_id)
        .fetch_all(self.pool)
        .await?;

        Ok(assets)
    }

    /// Busca imagem por ID.
    pub async fn find_by_id(&self, id: &str) -> Result<Option<ImageAsset>, AppError> {
        let asset = sqlx::query_as::<_, ImageAsset>("SELECT * FROM image_assets WHERE id = ?")
            .bind(id)
            .fetch_optional(self.pool)
            .await?;

        Ok(asset)
    }

    /// Vincula ou desvincula uma imagem como capa/card do livro.
    pub async fn set_book_card_image(
        &self,
        book_id: &str,
        asset_id: Option<&str>,
    ) -> Result<(), AppError> {
        sqlx::query(
            "UPDATE books SET card_image_asset_id = ?, updated_at = datetime('now') WHERE id = ?",
        )
        .bind(asset_id)
        .bind(book_id)
        .execute(self.pool)
        .await?;

        Ok(())
    }

    /// Valida que o perfil existe e que o proprietário lógico pertence a esse perfil.
    pub async fn verify_owner_in_profile(
        conn: &mut SqliteConnection,
        profile_id: &str,
        owner_kind: &str,
        owner_id: &str,
    ) -> Result<(), AppError> {
        let profile_exists: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM local_profiles WHERE id = ?")
                .bind(profile_id)
                .fetch_one(&mut *conn)
                .await?;
        if profile_exists == 0 {
            return Err(AppError::NotFound("Perfil local não encontrado.".into()));
        }

        let exists: i64 = match owner_kind {
            "profile" => i64::from(owner_id == profile_id),
            "draft_session" | "map" | "cover_project" => 1,
            "book" => {
                sqlx::query_scalar(
                    "SELECT COUNT(*) FROM books WHERE id = ? AND profile_id = ? AND deleted_at IS NULL",
                )
                .bind(owner_id)
                .bind(profile_id)
                .fetch_one(&mut *conn)
                .await?
            }
            "series" => {
                sqlx::query_scalar(
                    "SELECT COUNT(*) FROM series WHERE id = ? AND profile_id = ? AND deleted_at IS NULL",
                )
                .bind(owner_id)
                .bind(profile_id)
                .fetch_one(&mut *conn)
                .await?
            }
            "universe" => {
                sqlx::query_scalar(
                    "SELECT COUNT(*) FROM universes WHERE id = ? AND profile_id = ? AND deleted_at IS NULL",
                )
                .bind(owner_id)
                .bind(profile_id)
                .fetch_one(&mut *conn)
                .await?
            }
            "codex_entity" => {
                sqlx::query_scalar(
                    "SELECT COUNT(*) FROM codex_entities WHERE id = ? AND profile_id = ? AND deleted_at IS NULL",
                )
                .bind(owner_id)
                .bind(profile_id)
                .fetch_one(&mut *conn)
                .await?
            }
            _ => {
                return Err(AppError::Validation(
                    "Tipo de proprietário de ativo inválido.".into(),
                ))
            }
        };

        if exists == 0 {
            return Err(AppError::Validation(
                "O proprietário informado não pertence ao perfil ativo.".into(),
            ));
        }
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn insert_staging(
        conn: &mut SqliteConnection,
        id: &str,
        profile_id: &str,
        asset_kind: &str,
        owner_kind: &str,
        owner_id: &str,
        original_filename: &str,
        storage_key: &str,
        mime_type: &str,
        width_px: i64,
        height_px: i64,
        orientation: i64,
        byte_size: i64,
        sha256: &str,
    ) -> Result<ImageAsset, AppError> {
        let asset = sqlx::query_as::<_, ImageAsset>(
            r#"
            INSERT INTO image_assets (
                id, profile_id, book_id, codex_entity_id,
                asset_kind, owner_kind, owner_id, status, orientation,
                original_filename, storage_key, mime_type,
                width_px, height_px, byte_size, sha256,
                created_at, updated_at
            ) VALUES (
                ?, ?, NULL, NULL,
                ?, ?, ?, 'staging', ?,
                ?, ?, ?,
                ?, ?, ?, ?,
                datetime('now'), datetime('now')
            )
            RETURNING *
            "#,
        )
        .bind(id)
        .bind(profile_id)
        .bind(asset_kind)
        .bind(owner_kind)
        .bind(owner_id)
        .bind(orientation)
        .bind(original_filename)
        .bind(storage_key)
        .bind(mime_type)
        .bind(width_px)
        .bind(height_px)
        .bind(byte_size)
        .bind(sha256)
        .fetch_one(&mut *conn)
        .await?;
        Ok(asset)
    }

    pub async fn find_for_profile(
        conn: &mut SqliteConnection,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Option<ImageAsset>, AppError> {
        let asset = sqlx::query_as::<_, ImageAsset>(
            "SELECT * FROM image_assets WHERE id = ? AND profile_id = ?",
        )
        .bind(asset_id)
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(asset)
    }

    pub async fn promote_staging(
        conn: &mut SqliteConnection,
        asset_id: &str,
        profile_id: &str,
        asset_kind: &str,
        owner_kind: &str,
        owner_id: &str,
        new_storage_key: &str,
    ) -> Result<ImageAsset, AppError> {
        let book_id = if owner_kind == "book" {
            Some(owner_id)
        } else {
            None
        };
        let codex_entity_id = if owner_kind == "codex_entity" {
            Some(owner_id)
        } else {
            None
        };
        let asset = sqlx::query_as::<_, ImageAsset>(
            r#"
            UPDATE image_assets
            SET status = 'active',
                asset_kind = ?,
                owner_kind = ?,
                owner_id = ?,
                book_id = ?,
                codex_entity_id = ?,
                storage_key = ?,
                updated_at = datetime('now')
            WHERE id = ? AND profile_id = ? AND status = 'staging'
            RETURNING *
            "#,
        )
        .bind(asset_kind)
        .bind(owner_kind)
        .bind(owner_id)
        .bind(book_id)
        .bind(codex_entity_id)
        .bind(new_storage_key)
        .bind(asset_id)
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?
        .ok_or_else(|| AppError::NotFound("Ativo temporário não encontrado.".into()))?;
        Ok(asset)
    }

    pub async fn delete_staging(
        conn: &mut SqliteConnection,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Option<ImageAsset>, AppError> {
        let asset = sqlx::query_as::<_, ImageAsset>(
            "DELETE FROM image_assets
             WHERE id = ? AND profile_id = ? AND status = 'staging'
             RETURNING *",
        )
        .bind(asset_id)
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(asset)
    }

    pub async fn list_stale_staging(
        conn: &mut SqliteConnection,
        profile_id: Option<&str>,
        max_age_secs: i64,
    ) -> Result<Vec<ImageAsset>, AppError> {
        let threshold = format!("-{} seconds", max_age_secs.max(0));
        let rows = match profile_id {
            Some(pid) => {
                sqlx::query_as::<_, ImageAsset>(
                    "SELECT * FROM image_assets
                     WHERE status = 'staging' AND profile_id = ?
                       AND created_at <= datetime('now', ?)
                     ORDER BY created_at ASC",
                )
                .bind(pid)
                .bind(threshold)
                .fetch_all(&mut *conn)
                .await?
            }
            None => {
                sqlx::query_as::<_, ImageAsset>(
                    "SELECT * FROM image_assets
                     WHERE status = 'staging'
                       AND created_at <= datetime('now', ?)
                     ORDER BY created_at ASC",
                )
                .bind(threshold)
                .fetch_all(&mut *conn)
                .await?
            }
        };
        Ok(rows)
    }

    pub async fn list_by_owner(
        conn: &mut SqliteConnection,
        profile_id: &str,
        owner_kind: &str,
        owner_id: &str,
    ) -> Result<Vec<ImageAsset>, AppError> {
        let rows = sqlx::query_as::<_, ImageAsset>(
            r#"
            SELECT DISTINCT ia.*
            FROM image_assets ia
            LEFT JOIN asset_references ar
              ON ar.asset_id = ia.id AND ar.profile_id = ia.profile_id
            WHERE ia.profile_id = ?
              AND (
                (ia.owner_kind = ? AND ia.owner_id = ?)
                OR (ar.owner_kind = ? AND ar.owner_id = ?)
              )
            ORDER BY ia.created_at DESC
            "#,
        )
        .bind(profile_id)
        .bind(owner_kind)
        .bind(owner_id)
        .bind(owner_kind)
        .bind(owner_id)
        .fetch_all(&mut *conn)
        .await?;
        Ok(rows)
    }

    pub async fn attach_reference(
        conn: &mut SqliteConnection,
        ref_id: &str,
        profile_id: &str,
        asset_id: &str,
        owner_kind: &str,
        owner_id: &str,
        role: &str,
    ) -> Result<AssetReference, AppError> {
        sqlx::query(
            "INSERT INTO asset_references (
                id, profile_id, asset_id, owner_kind, owner_id, role, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(asset_id, owner_kind, owner_id, role) DO NOTHING",
        )
        .bind(ref_id)
        .bind(profile_id)
        .bind(asset_id)
        .bind(owner_kind)
        .bind(owner_id)
        .bind(role)
        .execute(&mut *conn)
        .await?;

        let reference = sqlx::query_as::<_, AssetReference>(
            "SELECT * FROM asset_references
             WHERE asset_id = ? AND owner_kind = ? AND owner_id = ? AND role = ?",
        )
        .bind(asset_id)
        .bind(owner_kind)
        .bind(owner_id)
        .bind(role)
        .fetch_one(&mut *conn)
        .await?;
        Ok(reference)
    }

    pub async fn detach_reference(
        conn: &mut SqliteConnection,
        profile_id: &str,
        asset_id: &str,
        owner_kind: &str,
        owner_id: &str,
        role: Option<&str>,
    ) -> Result<u64, AppError> {
        let affected = match role {
            Some(r) => {
                sqlx::query(
                    "DELETE FROM asset_references
                     WHERE profile_id = ? AND asset_id = ? AND owner_kind = ? AND owner_id = ? AND role = ?",
                )
                .bind(profile_id)
                .bind(asset_id)
                .bind(owner_kind)
                .bind(owner_id)
                .bind(r)
                .execute(&mut *conn)
                .await?
                .rows_affected()
            }
            None => {
                sqlx::query(
                    "DELETE FROM asset_references
                     WHERE profile_id = ? AND asset_id = ? AND owner_kind = ? AND owner_id = ?",
                )
                .bind(profile_id)
                .bind(asset_id)
                .bind(owner_kind)
                .bind(owner_id)
                .execute(&mut *conn)
                .await?
                .rows_affected()
            }
        };
        Ok(affected)
    }

    pub async fn list_references(
        conn: &mut SqliteConnection,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Vec<AssetReference>, AppError> {
        let rows = sqlx::query_as::<_, AssetReference>(
            "SELECT * FROM asset_references
             WHERE profile_id = ? AND asset_id = ?
             ORDER BY created_at ASC",
        )
        .bind(profile_id)
        .bind(asset_id)
        .fetch_all(&mut *conn)
        .await?;
        Ok(rows)
    }

    pub async fn count_total_references(
        conn: &mut SqliteConnection,
        asset_id: &str,
    ) -> Result<i64, AppError> {
        let explicit: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM asset_references WHERE asset_id = ?")
                .bind(asset_id)
                .fetch_one(&mut *conn)
                .await?;
        let book_cards: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM books WHERE card_image_asset_id = ? AND deleted_at IS NULL",
        )
        .bind(asset_id)
        .fetch_one(&mut *conn)
        .await?;
        let gallery: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM codex_entity_images WHERE image_asset_id = ? AND deleted_at IS NULL",
        )
        .bind(asset_id)
        .fetch_one(&mut *conn)
        .await?;
        // Evita dupla contagem entre `asset_references` e colunas legadas usando o máximo por tipo.
        Ok(explicit.max(book_cards + gallery))
    }

    pub async fn count_blocking_fks(
        conn: &mut SqliteConnection,
        asset_id: &str,
    ) -> Result<i64, AppError> {
        let books_fk: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM books WHERE card_image_asset_id = ?")
                .bind(asset_id)
                .fetch_one(&mut *conn)
                .await?;
        let gallery_fk: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM codex_entity_images WHERE image_asset_id = ?")
                .bind(asset_id)
                .fetch_one(&mut *conn)
                .await?;
        let refs_fk: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM asset_references WHERE asset_id = ?")
                .bind(asset_id)
                .fetch_one(&mut *conn)
                .await?;
        Ok(books_fk + gallery_fk + refs_fk)
    }

    pub async fn delete_asset_row_if_unreferenced(
        conn: &mut SqliteConnection,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Option<ImageAsset>, AppError> {
        if Self::count_blocking_fks(conn, asset_id).await? > 0 {
            return Ok(None);
        }
        let removed = sqlx::query_as::<_, ImageAsset>(
            "DELETE FROM image_assets WHERE id = ? AND profile_id = ? RETURNING *",
        )
        .bind(asset_id)
        .bind(profile_id)
        .fetch_optional(&mut *conn)
        .await?;
        Ok(removed)
    }
}
