use crate::domain::image_asset::{
    AssetReference, AttachAssetReferenceInput, CleanupStagingResult, CommitAssetInput,
    DetachAssetReferenceInput, DetachAssetResult, ImageAsset, ImportImageInput,
    ReadAssetMediaInput, SharedAsset, StageAssetInput,
};
use crate::error::AppError;
use crate::repositories::image_asset_repository::ImageAssetRepository;
use crate::services::asset_media::{
    detect_mime_data_url, encode_data_url, render_thumbnail_png, thumbnail_path,
    validate_and_prepare, validate_images_key, validate_managed_key, validate_safe_id,
    MAX_ASSET_BYTES,
};
use sqlx::SqlitePool;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use uuid::Uuid;

pub struct ImageAssetService<'a> {
    pool: &'a SqlitePool,
    storage_dir: &'a Path,
}

impl<'a> ImageAssetService<'a> {
    pub fn new(pool: &'a SqlitePool, storage_dir: &'a Path) -> Self {
        Self { pool, storage_dir }
    }

    /// Importa uma imagem de livro (compatível com o fluxo legado, usando o pipeline C05).
    pub async fn import_image(&self, input: ImportImageInput) -> Result<ImageAsset, AppError> {
        validate_safe_id(&input.book_id, "Identificador de livro")?;
        let repo = ImageAssetRepository::new(self.pool);
        let profile_id = repo.find_book_profile(&input.book_id).await?;

        let raw_b64 = input.data_base64;
        let prepared = tauri::async_runtime::spawn_blocking(move || {
            validate_and_prepare(&raw_b64, MAX_ASSET_BYTES, true)
        })
        .await
        .map_err(|_| AppError::Validation("Não foi possível processar a imagem.".into()))??;

        let asset_id = Uuid::now_v7().to_string();
        let staging_key = format!(
            "staging/assets/{}/book/{}/{}.{}",
            profile_id, input.book_id, asset_id, prepared.extension
        );
        let storage_key = format!(
            "images/{}/{}.{}",
            input.book_id, asset_id, prepared.extension
        );
        let staging_path = self.get_managed_path(&staging_key)?;
        let target_path = self.get_absolute_path(&storage_key)?;
        let thumb_path = thumbnail_path(self.storage_dir, &profile_id, &asset_id)?;

        write_atomic_via_staging(
            &staging_path,
            &target_path,
            &thumb_path,
            &prepared.bytes,
            &prepared.thumbnail_png,
        )?;

        match repo
            .create(
                &asset_id,
                &profile_id,
                &input.book_id,
                &sanitize_filename(&input.original_filename),
                &storage_key,
                prepared.mime_type,
                i64::from(prepared.width_px),
                i64::from(prepared.height_px),
                i64::from(prepared.orientation),
                prepared.bytes.len() as i64,
                &prepared.sha256,
            )
            .await
        {
            Ok(asset) => Ok(asset),
            Err(error) => {
                let _ = fs::remove_file(&target_path);
                let _ = fs::remove_file(&thumb_path);
                Err(error)
            }
        }
    }

    pub async fn list_images(&self, book_id: &str) -> Result<Vec<ImageAsset>, AppError> {
        let repo = ImageAssetRepository::new(self.pool);
        repo.list_by_book(book_id).await
    }

    pub async fn set_card_image(
        &self,
        book_id: &str,
        asset_id: Option<&str>,
    ) -> Result<(), AppError> {
        let repo = ImageAssetRepository::new(self.pool);
        repo.set_book_card_image(book_id, asset_id).await
    }

    /// Importa um ativo em área temporária isolada por perfil e proprietário (C05).
    pub async fn stage_asset(&self, input: StageAssetInput) -> Result<SharedAsset, AppError> {
        validate_safe_id(&input.profile_id, "Identificador de perfil")?;
        validate_safe_id(&input.owner_id, "Identificador de proprietário")?;
        validate_asset_kind(&input.asset_kind)?;
        validate_asset_owner_kind(&input.owner_kind)?;
        let filename = sanitize_filename(&input.original_filename);

        let mut check_conn = self.pool.acquire().await?;
        ImageAssetRepository::verify_owner_in_profile(
            &mut check_conn,
            &input.profile_id,
            &input.owner_kind,
            &input.owner_id,
        )
        .await?;
        drop(check_conn);

        let raw_b64 = input.data_base64;
        let prepared = tauri::async_runtime::spawn_blocking(move || {
            validate_and_prepare(&raw_b64, MAX_ASSET_BYTES, false)
        })
        .await
        .map_err(|_| AppError::Validation("Não foi possível processar a imagem.".into()))??;

        let asset_id = Uuid::now_v7().to_string();
        let storage_key = format!(
            "staging/assets/{}/{}/{}/{}.{}",
            input.profile_id, input.owner_kind, input.owner_id, asset_id, prepared.extension
        );
        let staging_path = self.get_managed_path(&storage_key)?;
        let thumb_path = thumbnail_path(self.storage_dir, &input.profile_id, &asset_id)?;

        write_file_synced(&staging_path, &prepared.bytes)?;
        let _ = write_file_synced(&thumb_path, &prepared.thumbnail_png);

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let inserted = ImageAssetRepository::insert_staging(
            &mut tx,
            &asset_id,
            &input.profile_id,
            &input.asset_kind,
            &input.owner_kind,
            &input.owner_id,
            &filename,
            &storage_key,
            prepared.mime_type,
            i64::from(prepared.width_px),
            i64::from(prepared.height_px),
            i64::from(prepared.orientation),
            prepared.bytes.len() as i64,
            &prepared.sha256,
        )
        .await;

        match inserted {
            Ok(asset) => {
                tx.commit().await?;
                Ok(SharedAsset {
                    asset,
                    reference_count: 0,
                })
            }
            Err(error) => {
                let _ = fs::remove_file(&staging_path);
                let _ = fs::remove_file(&thumb_path);
                Err(error)
            }
        }
    }

    /// Promove um ativo temporário (`staging`) para armazenamento definitivo (`images/shared/`).
    pub async fn commit_staged_asset(
        &self,
        input: CommitAssetInput,
    ) -> Result<SharedAsset, AppError> {
        validate_safe_id(&input.profile_id, "Identificador de perfil")?;
        validate_safe_id(&input.asset_id, "Identificador de ativo")?;

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let existing =
            ImageAssetRepository::find_for_profile(&mut tx, &input.profile_id, &input.asset_id)
                .await?
                .ok_or_else(|| AppError::NotFound("Ativo temporário não encontrado.".into()))?;
        if existing.status != "staging" {
            return Err(AppError::Validation(
                "Apenas ativos temporários podem ser confirmados.".into(),
            ));
        }

        let target_owner_kind = input
            .target_owner_kind
            .as_deref()
            .unwrap_or(&existing.owner_kind);
        let target_owner_id = input
            .target_owner_id
            .as_deref()
            .unwrap_or(&existing.owner_id);
        let asset_kind = input.asset_kind.as_deref().unwrap_or(&existing.asset_kind);
        let role = input.role.as_deref().unwrap_or("attachment");

        validate_asset_kind(asset_kind)?;
        validate_asset_owner_kind(target_owner_kind)?;
        validate_safe_id(target_owner_id, "Identificador de proprietário")?;
        validate_role(role)?;

        ImageAssetRepository::verify_owner_in_profile(
            &mut tx,
            &input.profile_id,
            target_owner_kind,
            target_owner_id,
        )
        .await?;

        let ext = Path::new(&existing.storage_key)
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("png");
        let new_key = format!("images/shared/{}/{}.{}", input.profile_id, existing.id, ext);
        let src = self.get_managed_path(&existing.storage_key)?;
        let dst = self.get_absolute_path(&new_key)?;

        if let Some(parent) = dst.parent() {
            fs::create_dir_all(parent).map_err(|e| {
                eprintln!("AssetService: failed to create shared dir: {e}");
                AppError::Validation("Não foi possível preparar a pasta de ativos.".into())
            })?;
        }
        fs::rename(&src, &dst).map_err(|e| {
            eprintln!("AssetService: failed to promote staged file: {e}");
            AppError::Validation(
                "Não foi possível confirmar o arquivo da imagem. O rascunho foi preservado.".into(),
            )
        })?;

        let db_result = async {
            let asset = ImageAssetRepository::promote_staging(
                &mut tx,
                &existing.id,
                &input.profile_id,
                asset_kind,
                target_owner_kind,
                target_owner_id,
                &new_key,
            )
            .await?;
            let ref_id = Uuid::now_v7().to_string();
            ImageAssetRepository::attach_reference(
                &mut tx,
                &ref_id,
                &input.profile_id,
                &asset.id,
                target_owner_kind,
                target_owner_id,
                role,
            )
            .await?;
            let reference_count =
                ImageAssetRepository::count_total_references(&mut tx, &asset.id).await?;
            tx.commit().await?;
            Ok(SharedAsset {
                asset,
                reference_count,
            })
        }
        .await;

        if db_result.is_err() {
            let _ = fs::rename(&dst, &src);
        }
        db_result
    }

    /// Cancela e remove um ativo temporário do perfil, sem afetar ativos ativos.
    pub async fn cancel_staged_asset(
        &self,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<bool, AppError> {
        validate_safe_id(profile_id, "Identificador de perfil")?;
        validate_safe_id(asset_id, "Identificador de ativo")?;

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let removed = ImageAssetRepository::delete_staging(&mut tx, profile_id, asset_id).await?;
        tx.commit().await?;

        let Some(asset) = removed else {
            return Ok(false);
        };
        if let Ok(path) = self.get_managed_path(&asset.storage_key) {
            let _ = fs::remove_file(path);
        }
        if let Ok(thumb) = thumbnail_path(self.storage_dir, profile_id, asset_id) {
            let _ = fs::remove_file(thumb);
        }
        Ok(true)
    }

    /// Atalho transacional stage + commit para importação direta definitiva (C05).
    pub async fn import_shared_asset(
        &self,
        input: StageAssetInput,
        role: Option<String>,
    ) -> Result<SharedAsset, AppError> {
        let profile_id = input.profile_id.clone();
        let owner_kind = input.owner_kind.clone();
        let owner_id = input.owner_id.clone();
        let asset_kind = input.asset_kind.clone();
        let staged = self.stage_asset(input).await?;
        let commit_res = self
            .commit_staged_asset(CommitAssetInput {
                profile_id: profile_id.clone(),
                asset_id: staged.asset.id.clone(),
                target_owner_kind: Some(owner_kind),
                target_owner_id: Some(owner_id),
                asset_kind: Some(asset_kind),
                role,
            })
            .await;
        if commit_res.is_err() {
            let _ = self
                .cancel_staged_asset(&profile_id, &staged.asset.id)
                .await;
        }
        commit_res
    }

    pub async fn get_shared_asset(
        &self,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Option<SharedAsset>, AppError> {
        validate_safe_id(profile_id, "Identificador de perfil")?;
        validate_safe_id(asset_id, "Identificador de ativo")?;
        let mut conn = self.pool.acquire().await?;
        let Some(asset) =
            ImageAssetRepository::find_for_profile(&mut conn, profile_id, asset_id).await?
        else {
            return Ok(None);
        };
        let reference_count =
            ImageAssetRepository::count_total_references(&mut conn, &asset.id).await?;
        Ok(Some(SharedAsset {
            asset,
            reference_count,
        }))
    }

    pub async fn list_owner_assets(
        &self,
        profile_id: &str,
        owner_kind: &str,
        owner_id: &str,
    ) -> Result<Vec<SharedAsset>, AppError> {
        validate_safe_id(profile_id, "Identificador de perfil")?;
        validate_asset_owner_kind(owner_kind)?;
        validate_safe_id(owner_id, "Identificador de proprietário")?;
        let mut conn = self.pool.acquire().await?;
        let rows = ImageAssetRepository::list_by_owner(&mut conn, profile_id, owner_kind, owner_id)
            .await?;
        let mut out = Vec::with_capacity(rows.len());
        for asset in rows {
            let reference_count =
                ImageAssetRepository::count_total_references(&mut conn, &asset.id).await?;
            out.push(SharedAsset {
                asset,
                reference_count,
            });
        }
        Ok(out)
    }

    pub async fn attach_asset_reference(
        &self,
        input: AttachAssetReferenceInput,
    ) -> Result<AssetReference, AppError> {
        validate_safe_id(&input.profile_id, "Identificador de perfil")?;
        validate_safe_id(&input.asset_id, "Identificador de ativo")?;
        validate_reference_owner_kind(&input.owner_kind)?;
        validate_safe_id(&input.owner_id, "Identificador de proprietário")?;
        let role = input.role.as_deref().unwrap_or("attachment");
        validate_role(role)?;

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let asset =
            ImageAssetRepository::find_for_profile(&mut tx, &input.profile_id, &input.asset_id)
                .await?
                .ok_or_else(|| AppError::NotFound("Ativo não encontrado neste perfil.".into()))?;
        if asset.status != "active" {
            return Err(AppError::Validation(
                "Confirme o ativo temporário antes de compartilhá-lo.".into(),
            ));
        }
        ImageAssetRepository::verify_owner_in_profile(
            &mut tx,
            &input.profile_id,
            &input.owner_kind,
            &input.owner_id,
        )
        .await?;
        let ref_id = Uuid::now_v7().to_string();
        let reference = ImageAssetRepository::attach_reference(
            &mut tx,
            &ref_id,
            &input.profile_id,
            &input.asset_id,
            &input.owner_kind,
            &input.owner_id,
            role,
        )
        .await?;
        tx.commit().await?;
        Ok(reference)
    }

    pub async fn list_asset_references(
        &self,
        profile_id: &str,
        asset_id: &str,
    ) -> Result<Vec<AssetReference>, AppError> {
        validate_safe_id(profile_id, "Identificador de perfil")?;
        validate_safe_id(asset_id, "Identificador de ativo")?;
        let mut conn = self.pool.acquire().await?;
        ImageAssetRepository::list_references(&mut conn, profile_id, asset_id).await
    }

    /// Remove uma referência lógica sem nunca apagar originais ainda referenciados.
    pub async fn detach_asset_reference(
        &self,
        input: DetachAssetReferenceInput,
    ) -> Result<DetachAssetResult, AppError> {
        validate_safe_id(&input.profile_id, "Identificador de perfil")?;
        validate_safe_id(&input.asset_id, "Identificador de ativo")?;
        validate_reference_owner_kind(&input.owner_kind)?;
        validate_safe_id(&input.owner_id, "Identificador de proprietário")?;
        if let Some(role) = input.role.as_deref() {
            validate_role(role)?;
        }

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let _asset =
            ImageAssetRepository::find_for_profile(&mut tx, &input.profile_id, &input.asset_id)
                .await?
                .ok_or_else(|| AppError::NotFound("Ativo não encontrado neste perfil.".into()))?;

        ImageAssetRepository::detach_reference(
            &mut tx,
            &input.profile_id,
            &input.asset_id,
            &input.owner_kind,
            &input.owner_id,
            input.role.as_deref(),
        )
        .await?;

        let remaining =
            ImageAssetRepository::count_total_references(&mut tx, &input.asset_id).await?;
        let want_delete = input.delete_unreferenced.unwrap_or(false);
        let removed_asset = if remaining == 0 && want_delete {
            ImageAssetRepository::delete_asset_row_if_unreferenced(
                &mut tx,
                &input.profile_id,
                &input.asset_id,
            )
            .await?
        } else {
            None
        };
        tx.commit().await?;

        let asset_deleted = removed_asset.is_some();
        if let Some(asset) = removed_asset {
            if let Ok(path) = self.get_managed_path(&asset.storage_key) {
                let _ = fs::remove_file(path);
            }
            if let Ok(thumb) = thumbnail_path(self.storage_dir, &input.profile_id, &input.asset_id)
            {
                let _ = fs::remove_file(thumb);
            }
        }

        Ok(DetachAssetResult {
            asset_id: input.asset_id,
            remaining_references: remaining,
            original_preserved: !asset_deleted,
            asset_deleted,
        })
    }

    /// Leitura autorizada por perfil de `original` ou `thumbnail` (com regeneração automática).
    pub async fn read_asset_media(&self, input: ReadAssetMediaInput) -> Result<String, AppError> {
        validate_safe_id(&input.profile_id, "Identificador de perfil")?;
        validate_safe_id(&input.asset_id, "Identificador de ativo")?;
        let mut conn = self.pool.acquire().await?;
        let asset =
            ImageAssetRepository::find_for_profile(&mut conn, &input.profile_id, &input.asset_id)
                .await?
                .ok_or_else(|| AppError::NotFound("Ativo não encontrado neste perfil.".into()))?;
        drop(conn);

        match input.variant.as_str() {
            "original" => {
                let path = self.get_managed_path(&asset.storage_key)?;
                let bytes = fs::read(&path).map_err(|e| {
                    eprintln!(
                        "AssetService: failed to read original {}: {e}",
                        asset.storage_key
                    );
                    AppError::Validation("Não foi possível ler a imagem original.".into())
                })?;
                detect_mime_data_url(&bytes, true)
            }
            "thumbnail" => {
                let thumb = thumbnail_path(self.storage_dir, &input.profile_id, &input.asset_id)?;
                if let Ok(bytes) = fs::read(&thumb) {
                    return Ok(encode_data_url(&bytes, "image/png"));
                }
                let orig_path = self.get_managed_path(&asset.storage_key)?;
                let orig_bytes = fs::read(&orig_path).map_err(|e| {
                    eprintln!(
                        "AssetService: failed to read original for thumbnail {}: {e}",
                        asset.storage_key
                    );
                    AppError::Validation("Não foi possível ler a imagem solicitada.".into())
                })?;
                let thumb_bytes =
                    tauri::async_runtime::spawn_blocking(move || render_thumbnail_png(&orig_bytes))
                        .await
                        .map_err(|_| {
                            AppError::Validation("Não foi possível gerar a miniatura.".into())
                        })??;
                let _ = write_file_synced(&thumb, &thumb_bytes);
                Ok(encode_data_url(&thumb_bytes, "image/png"))
            }
            _ => Err(AppError::Validation(
                "Variante de imagem inválida. Use 'original' ou 'thumbnail'.".into(),
            )),
        }
    }

    /// Remove registros `staging` vencidos e arquivos órfãos em `staging/assets/`.
    pub async fn cleanup_orphaned_staging(
        &self,
        profile_id: Option<&str>,
        max_age_secs: i64,
    ) -> Result<CleanupStagingResult, AppError> {
        if let Some(pid) = profile_id {
            validate_safe_id(pid, "Identificador de perfil")?;
        }
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let stale =
            ImageAssetRepository::list_stale_staging(&mut tx, profile_id, max_age_secs).await?;
        let mut removed_records = 0i64;
        let mut removed_files = 0i64;

        for asset in &stale {
            if ImageAssetRepository::delete_staging(&mut tx, &asset.profile_id, &asset.id)
                .await?
                .is_some()
            {
                removed_records += 1;
            }
        }
        tx.commit().await?;

        for asset in &stale {
            if let Ok(path) = self.get_managed_path(&asset.storage_key) {
                if fs::remove_file(path).is_ok() {
                    removed_files += 1;
                }
            }
            if let Ok(thumb) = thumbnail_path(self.storage_dir, &asset.profile_id, &asset.id) {
                let _ = fs::remove_file(thumb);
            }
        }
        Ok(CleanupStagingResult {
            removed_records,
            removed_files,
        })
    }

    /// Retorna o caminho absoluto dentro de `storage_dir/images/`, bloqueando traversal.
    pub fn get_absolute_path(&self, storage_key: &str) -> Result<PathBuf, AppError> {
        let relative = validate_images_key(storage_key)?;
        Ok(self.storage_dir.join(relative))
    }

    fn get_managed_path(&self, storage_key: &str) -> Result<PathBuf, AppError> {
        let relative = validate_managed_key(storage_key)?;
        Ok(self.storage_dir.join(relative))
    }

    /// Lê os bytes da imagem do disco e retorna como data URL Base64 para exibição segura.
    pub async fn read_image_data_url(&self, storage_key: &str) -> Result<String, AppError> {
        let path = self.get_absolute_path(storage_key)?;
        let bytes = fs::read(&path).map_err(|e| {
            eprintln!("ImageAsset: failed to read image {storage_key}: {e}");
            AppError::Validation("Não foi possível ler a imagem solicitada.".into())
        })?;
        let mime = match path
            .extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.to_ascii_lowercase())
            .as_deref()
        {
            Some("jpg" | "jpeg") => "image/jpeg",
            Some("webp") => "image/webp",
            Some("gif") => "image/gif",
            _ => "image/png",
        };
        Ok(encode_data_url(&bytes, mime))
    }
}

fn write_file_synced(path: &Path, bytes: &[u8]) -> Result<(), AppError> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| {
            eprintln!("ImageAsset: failed to create directory: {e}");
            AppError::Validation("Não foi possível preparar a pasta de imagens.".into())
        })?;
    }
    let mut file = fs::File::create(path).map_err(|e| {
        eprintln!("ImageAsset: failed to create file: {e}");
        AppError::Validation("Não foi possível salvar a imagem em disco.".into())
    })?;
    file.write_all(bytes)
        .and_then(|_| file.sync_all())
        .map_err(|e| {
            let _ = fs::remove_file(path);
            eprintln!("ImageAsset: failed to write image file: {e}");
            AppError::Validation("Não foi possível salvar a imagem em disco.".into())
        })
}

fn write_atomic_via_staging(
    staging_path: &Path,
    target_path: &Path,
    thumb_path: &Path,
    original_bytes: &[u8],
    thumb_bytes: &[u8],
) -> Result<(), AppError> {
    write_file_synced(staging_path, original_bytes)?;
    if let Some(parent) = target_path.parent() {
        fs::create_dir_all(parent).map_err(|e| {
            let _ = fs::remove_file(staging_path);
            eprintln!("ImageAsset: failed to create target directory: {e}");
            AppError::Validation("Não foi possível preparar a pasta de imagens.".into())
        })?;
    }
    fs::rename(staging_path, target_path).map_err(|e| {
        let _ = fs::remove_file(staging_path);
        eprintln!("ImageAsset: failed to move staged image: {e}");
        AppError::Validation("Não foi possível concluir a gravação da imagem.".into())
    })?;
    let _ = write_file_synced(thumb_path, thumb_bytes);
    Ok(())
}

fn sanitize_filename(name: &str) -> String {
    let base = Path::new(name)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("imagem.png")
        .trim();
    if base.is_empty() {
        "imagem.png".into()
    } else {
        base.chars().take(180).collect()
    }
}

fn validate_asset_kind(kind: &str) -> Result<(), AppError> {
    if matches!(kind, "cover" | "gallery" | "sheet_draft" | "map" | "temp") {
        Ok(())
    } else {
        Err(AppError::Validation("Tipo de ativo inválido.".into()))
    }
}

fn validate_asset_owner_kind(kind: &str) -> Result<(), AppError> {
    if matches!(
        kind,
        "book" | "codex_entity" | "series" | "universe" | "profile" | "draft_session"
    ) {
        Ok(())
    } else {
        Err(AppError::Validation(
            "Tipo de proprietário de ativo inválido.".into(),
        ))
    }
}

fn validate_reference_owner_kind(kind: &str) -> Result<(), AppError> {
    if matches!(
        kind,
        "book"
            | "codex_entity"
            | "series"
            | "universe"
            | "profile"
            | "draft_session"
            | "map"
            | "cover_project"
    ) {
        Ok(())
    } else {
        Err(AppError::Validation(
            "Tipo de proprietário da referência inválido.".into(),
        ))
    }
}

fn validate_role(role: &str) -> Result<(), AppError> {
    let valid = !role.is_empty()
        && role.len() <= 64
        && role
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_');
    if valid {
        Ok(())
    } else {
        Err(AppError::Validation("Papel da referência inválido.".into()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::services::asset_media;
    use sqlx::sqlite::SqlitePoolOptions;
    use tempfile::tempdir;

    #[test]
    fn rejects_path_traversal_and_non_image_keys() {
        for bad in [
            "../my_book_writer.db",
            "images/../../etc/passwd",
            "/etc/passwd",
            "images\\book\\a.png",
            "C:/images/a.png",
            "images/book/secret.sqlite",
            "backups/pre-restore.mbwbackup",
            "",
        ] {
            assert!(
                asset_media::validate_images_key(bad).is_err(),
                "should reject {bad}"
            );
        }
        assert!(asset_media::validate_images_key("images/book-1/asset-1.png").is_ok());
        assert!(asset_media::validate_images_key("images/codex/asset-1.webp").is_ok());
        assert!(asset_media::validate_staging_key("staging/assets/p1/book/b1/a1.png").is_ok());
        assert!(asset_media::validate_staging_key("images/book-1/asset-1.png").is_err());
    }

    #[test]
    fn rejects_invalid_ids() {
        assert!(validate_safe_id("../evil", "Livro").is_err());
        assert!(validate_safe_id("book/1", "Livro").is_err());
        assert!(validate_safe_id("", "Livro").is_err());
        assert!(validate_safe_id("book-019213bc_1", "Livro").is_ok());
    }

    #[test]
    fn read_image_data_url_blocks_outside_files_and_reads_valid_image() {
        tauri::async_runtime::block_on(async {
            let dir = tempdir().unwrap();
            let pool = SqlitePoolOptions::new()
                .connect("sqlite::memory:")
                .await
                .unwrap();
            let service = ImageAssetService::new(&pool, dir.path());

            fs::write(dir.path().join("my_book_writer.db"), b"secret").unwrap();
            assert!(service
                .read_image_data_url("my_book_writer.db")
                .await
                .is_err());
            assert!(service
                .read_image_data_url("images/../my_book_writer.db")
                .await
                .is_err());

            let rel = "images/book-1/cover.png";
            let full = dir.path().join(rel);
            fs::create_dir_all(full.parent().unwrap()).unwrap();
            fs::write(&full, b"\x89PNG").unwrap();
            let url = service.read_image_data_url(rel).await.unwrap();
            assert!(url.starts_with("data:image/png;base64,"));
        });
    }

    #[test]
    fn desktop_security_config_enforces_csp_and_least_privilege() {
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../../tauri.conf.json")).unwrap();
        let csp = conf["app"]["security"]["csp"]
            .as_str()
            .expect("app.security.csp must be a non-null string");
        assert!(csp.contains("default-src 'self'"));
        assert!(csp.contains("script-src 'self'"));
        assert!(!csp.contains("script-src 'self' 'unsafe-inline'"));
        assert!(!csp.contains("'unsafe-eval'"));
        assert!(csp.contains("object-src 'none'"));

        let cap: serde_json::Value =
            serde_json::from_str(include_str!("../../capabilities/default.json")).unwrap();
        let perms: Vec<&str> = cap["permissions"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|v| v.as_str())
            .collect();
        assert!(!perms.contains(&"sql:default"));
        assert!(!perms.contains(&"opener:default"));
    }
}
