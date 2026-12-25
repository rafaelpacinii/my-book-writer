//! Validação e atualização da cópia preparada, sempre fora do banco em uso.

use super::backup_error;
use crate::error::AppError;
use crate::repositories::backup_repository::{BackupRepository, StoredAsset};
use sqlx::migrate::{MigrateError, Migrator};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::path::Path;

pub static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

pub fn schema_version() -> i64 {
    MIGRATOR.iter().map(|m| m.version).max().unwrap_or(0)
}

/// Abre um arquivo da área temporária. `DELETE` torna o arquivo autocontido (sem WAL).
pub async fn open(path: &Path) -> Result<SqlitePool, AppError> {
    let options = SqliteConnectOptions::new()
        .filename(path)
        .journal_mode(SqliteJournalMode::Delete)
        .foreign_keys(false);
    SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(options)
        .await
        .map_err(|e| backup_error("Não foi possível abrir o banco de dados do backup.", e))
}

/// Valida integridade e origem, aplica migrations e lista as imagens referenciadas.
pub async fn prepare(path: &Path) -> Result<Vec<StoredAsset>, AppError> {
    let pool = open(path).await?;
    let result = prepare_with(&pool).await;
    pool.close().await;
    result
}

async fn prepare_with(pool: &SqlitePool) -> Result<Vec<StoredAsset>, AppError> {
    let repo = BackupRepository::new(pool);
    let status = repo
        .quick_check()
        .await
        .map_err(|e| backup_error("O banco do backup está corrompido.", e))?;
    if status != "ok" {
        return Err(backup_error(
            "O banco do backup falhou na verificação de integridade.",
            status,
        ));
    }
    if !repo.has_migration_history().await? {
        return Err(AppError::Backup(
            "O arquivo é um banco SQLite, mas não é um backup do My Book Writer.".into(),
        ));
    }
    crate::database::connection::reconcile_eol_migration_checksums(pool, &MIGRATOR).await?;
    MIGRATOR.run(pool).await.map_err(migrate_error)?;
    let violations = repo.foreign_key_violations().await?;
    if violations > 0 {
        return Err(AppError::Backup(format!(
            "O backup possui {violations} referência(s) inválida(s) entre registros e não pode ser restaurado."
        )));
    }
    repo.list_assets().await
}

fn migrate_error(error: MigrateError) -> AppError {
    match error {
        MigrateError::VersionMissing(_) => AppError::Backup(
            "Este backup foi criado por uma versão mais recente do aplicativo. Atualize o My Book Writer para restaurá-lo."
                .into(),
        ),
        other => backup_error(
            "Não foi possível atualizar a estrutura do backup para esta versão.",
            other,
        ),
    }
}
