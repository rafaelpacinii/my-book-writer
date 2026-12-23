//! Backup completo (`.mbwbackup`) e restauração transacional do banco local.

mod assets;
mod dialogs;
mod guard;
mod package;
mod staging;
#[cfg(test)]
mod tests;

use crate::domain::backup::{BackupExportResult, BackupImportResult, DatabaseStats};
use crate::error::AppError;
use crate::repositories::backup_repository::{self, BackupRepository};
use guard::OperationGuard;
use package::{SourceKind, DATABASE_ENTRY, EXTENSION};
use sqlx::SqlitePool;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::AppHandle;

const DATABASE_FILE: &str = "my_book_writer.db";
const EMERGENCY_DIR: &str = "backups";
const EMERGENCY_PREFIX: &str = "pre-restore-";
const EMERGENCY_KEEP: usize = 3;

/// Registra o detalhe técnico e devolve uma mensagem acionável ao usuário.
pub(crate) fn backup_error(context: &str, error: impl std::fmt::Display) -> AppError {
    eprintln!("Backup: {context}: {error}");
    AppError::Backup(context.into())
}

pub struct BackupService<'a> {
    pool: &'a SqlitePool,
    storage_dir: &'a Path,
}

impl<'a> BackupService<'a> {
    pub fn new(pool: &'a SqlitePool, storage_dir: &'a Path) -> Self {
        Self { pool, storage_dir }
    }

    pub fn get_db_path(&self) -> PathBuf {
        self.storage_dir.join(DATABASE_FILE)
    }

    pub async fn get_database_stats(&self) -> Result<DatabaseStats, AppError> {
        let db_path = self.get_db_path();
        let file_size_bytes = fs::metadata(&db_path)
            .map_err(|e| backup_error("Não foi possível ler o arquivo do banco de dados.", e))?
            .len();
        let counts = BackupRepository::new(self.pool)
            .counts()
            .await
            .map_err(|e| backup_error("Não foi possível ler as estatísticas do banco.", e))?;
        Ok(DatabaseStats {
            db_path: db_path.to_string_lossy().to_string(),
            file_size_bytes,
            books_count: counts.books,
            chapters_count: counts.chapters,
            versions_count: counts.versions,
        })
    }

    /// Pergunta o destino ao usuário; `None` quando o diálogo é cancelado.
    pub async fn export_backup(
        &self,
        app: &AppHandle,
    ) -> Result<Option<BackupExportResult>, AppError> {
        let filename = format!("my_book_writer_backup_{}.{EXTENSION}", unix_secs());
        match dialogs::pick_destination(app, filename).await? {
            Some(destination) => self.export_to(&destination).await.map(Some),
            None => Ok(None),
        }
    }

    pub async fn import_backup(
        &self,
        app: &AppHandle,
    ) -> Result<Option<BackupImportResult>, AppError> {
        match dialogs::pick_source(app).await? {
            Some(source) => self.import_from(&source).await.map(Some),
            None => Ok(None),
        }
    }

    pub async fn export_to(&self, destination: &Path) -> Result<BackupExportResult, AppError> {
        let _guard = OperationGuard::acquire(self.storage_dir)?;
        self.write_package(destination).await
    }

    pub async fn import_from(&self, source: &Path) -> Result<BackupImportResult, AppError> {
        let _guard = OperationGuard::acquire(self.storage_dir)?;
        let staging = self.staging_dir()?;
        let staged_db = staging.path().join(DATABASE_ENTRY);

        let kind = package::detect(source)?;
        let (source_path, db_path) = (source.to_path_buf(), staged_db.clone());
        let opened = blocking(move || match kind {
            SourceKind::Package => {
                let mut opened = package::Package::open(&source_path)?;
                opened.extract_database(&db_path)?;
                Ok(Some(opened))
            }
            SourceKind::LegacySqlite => {
                fs::copy(&source_path, &db_path)
                    .map_err(|e| backup_error("Não foi possível copiar o arquivo de backup.", e))?;
                Ok(None)
            }
        })
        .await?;

        let rows = staging::prepare(&staged_db).await?;
        let (storage_dir, staging_path) =
            (self.storage_dir.to_path_buf(), staging.path().to_path_buf());
        let staged_assets = blocking(move || {
            let mut opened = opened;
            assets::stage(opened.as_mut(), &rows, &storage_dir, &staging_path)
        })
        .await?;

        // Nada do estado atual foi alterado até aqui.
        let emergency = self.emergency_backup().await?;
        assets::install(&staged_assets)?;
        self.replace_database(&staged_db).await?;

        let counts = BackupRepository::new(self.pool)
            .counts()
            .await
            .map_err(|e| {
                backup_error(
                    "Backup restaurado, mas as estatísticas não puderam ser lidas.",
                    e,
                )
            })?;
        Ok(BackupImportResult {
            books_count: counts.books,
            chapters_count: counts.chapters,
            assets_restored: staged_assets.files.len() as i64,
            missing_assets: staged_assets.missing as i64,
            emergency_backup_path: emergency.to_string_lossy().to_string(),
        })
    }

    async fn write_package(&self, destination: &Path) -> Result<BackupExportResult, AppError> {
        let staging = self.staging_dir()?;
        let snapshot = staging.path().join(DATABASE_ENTRY);
        BackupRepository::new(self.pool)
            .vacuum_into(&snapshot)
            .await
            .map_err(|e| {
                backup_error("Não foi possível gerar uma cópia consistente do banco.", e)
            })?;
        let snapshot_pool = staging::open(&snapshot).await?;
        let rows = BackupRepository::new(&snapshot_pool).list_assets().await;
        snapshot_pool.close().await;
        let rows =
            rows.map_err(|e| backup_error("Não foi possível listar as imagens do banco.", e))?;

        let partial = partial_path(destination)?;
        let (target, storage_dir) = (partial.clone(), self.storage_dir.to_path_buf());
        let written = blocking(move || {
            let summary = package::write(
                &target,
                &snapshot,
                &rows,
                &storage_dir,
                staging::schema_version(),
                unix_secs(),
            )?;
            package::verify(&target)?;
            Ok(summary)
        })
        .await;
        let summary = match written {
            Ok(summary) => summary,
            Err(error) => {
                package::remove_if_exists(&partial)?;
                return Err(error);
            }
        };
        fs::rename(&partial, destination).map_err(|e| {
            backup_error(
                "Não foi possível concluir a gravação do backup no destino.",
                e,
            )
        })?;
        let file_size_bytes = fs::metadata(destination)
            .map_err(|e| backup_error("O backup foi gravado, mas não pôde ser conferido.", e))?
            .len();
        Ok(BackupExportResult {
            destination_path: destination.to_string_lossy().to_string(),
            file_size_bytes,
            assets_count: summary.included as i64,
            missing_assets: summary.missing as i64,
        })
    }

    /// Pacote completo do estado atual; se falhar, a restauração não começa.
    async fn emergency_backup(&self) -> Result<PathBuf, AppError> {
        let dir = self.storage_dir.join(EMERGENCY_DIR);
        fs::create_dir_all(&dir).map_err(|e| {
            backup_error(
                "Não foi possível criar a pasta de backups de emergência.",
                e,
            )
        })?;
        let millis = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis();
        let path = dir.join(format!("{EMERGENCY_PREFIX}{millis:016}.{EXTENSION}"));
        self.write_package(&path).await?;
        prune_emergency(&dir)?;
        Ok(path)
    }

    async fn replace_database(&self, staged: &Path) -> Result<(), AppError> {
        let mut conn = self
            .pool
            .acquire()
            .await
            .map_err(|e| backup_error("O banco atual está ocupado. Tente novamente.", e))?;
        let result = backup_repository::replace_all_from(&mut conn, staged).await;
        if let Err(error) = backup_repository::cleanup_restore(&mut conn).await {
            // Conexão em estado incerto não volta ao pool.
            eprintln!("Backup: discarding connection after cleanup failure: {error}");
            if let Err(close) = conn.close().await {
                eprintln!("Backup: failed to close connection: {close}");
            }
        }
        result.map_err(|error| match error {
            AppError::Backup(_) => error,
            other => backup_error(
                "Não foi possível aplicar o backup. Os dados atuais foram mantidos.",
                other,
            ),
        })
    }

    fn staging_dir(&self) -> Result<tempfile::TempDir, AppError> {
        // Mesmo volume do banco e das imagens: `rename` final é atômico.
        tempfile::Builder::new()
            .prefix(".backup-staging-")
            .tempdir_in(self.storage_dir)
            .map_err(|e| backup_error("Não foi possível criar a área temporária do backup.", e))
    }
}

async fn blocking<T: Send + 'static>(
    task: impl FnOnce() -> Result<T, AppError> + Send + 'static,
) -> Result<T, AppError> {
    tauri::async_runtime::spawn_blocking(task)
        .await
        .map_err(|e| backup_error("A operação de backup foi interrompida.", e))?
}

fn partial_path(destination: &Path) -> Result<PathBuf, AppError> {
    let name = destination
        .file_name()
        .ok_or_else(|| AppError::Backup("O destino do backup é inválido.".into()))?;
    let mut partial = name.to_os_string();
    partial.push(".partial");
    Ok(destination.with_file_name(partial))
}

fn prune_emergency(dir: &Path) -> Result<(), AppError> {
    let failed =
        |e: std::io::Error| backup_error("Não foi possível organizar os backups de emergência.", e);
    let mut files: Vec<PathBuf> = fs::read_dir(dir)
        .map_err(failed)?
        .filter_map(|entry| entry.ok().map(|entry| entry.path()))
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with(EMERGENCY_PREFIX) && name.ends_with(EXTENSION))
        })
        .collect();
    files.sort();
    let excess = files.len().saturating_sub(EMERGENCY_KEEP);
    for old in files.into_iter().take(excess) {
        fs::remove_file(old).map_err(failed)?;
    }
    Ok(())
}

fn unix_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
