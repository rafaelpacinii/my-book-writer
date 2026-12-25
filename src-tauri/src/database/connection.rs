use crate::error::AppError;
use sha2::{Digest, Sha384};
use sqlx::migrate::Migrator;
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use sqlx::{Row, SqlitePool};
use std::fs;
use tauri::{AppHandle, Manager};

static MIGRATOR: Migrator = sqlx::migrate!("./migrations");

pub async fn init_pool(app: &AppHandle) -> Result<SqlitePool, AppError> {
    // 1. Obtém o diretório seguro de dados da aplicação no sistema operacional
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| AppError::Validation(format!("Falha ao obter diretório do app: {}", e)))?;

    // Garante que a pasta existe no disco
    if !app_dir.exists() {
        fs::create_dir_all(&app_dir)
            .map_err(|e| AppError::Validation(format!("Falha ao criar diretório do app: {}", e)))?;
    }

    let db_path = app_dir.join("my_book_writer.db");

    // 2. Configurações avançadas da conexão SQLite
    let connect_options = SqliteConnectOptions::new()
        .filename(&db_path)
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .foreign_keys(true);

    // 3. Inicializa o pool com até 5 conexões concorrentes
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(connect_options)
        .await?;

    // 4. Aplica automaticamente as migrações da pasta `migrations/`
    run_migrations(&pool).await?;

    Ok(pool)
}

pub async fn run_migrations(pool: &SqlitePool) -> Result<(), AppError> {
    reconcile_eol_migration_checksums(pool, &MIGRATOR).await?;
    MIGRATOR
        .run(pool)
        .await
        .map_err(|e| AppError::Validation(format!("Falha ao executar migrações: {}", e)))
}

/// Reconciles `_sqlx_migrations` checksums ONLY when the stored SHA-384 matches
/// the exact LF or CRLF line-ending equivalent of an embedded migration SQL.
/// This prevents Windows/Linux checkout EOL differences from crashing startup
/// while still rejecting genuinely modified or tampered migrations.
pub(crate) async fn reconcile_eol_migration_checksums(
    pool: &SqlitePool,
    migrator: &Migrator,
) -> Result<(), AppError> {
    let table_exists: Option<i64> = sqlx::query_scalar(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '_sqlx_migrations'",
    )
    .fetch_optional(pool)
    .await?;

    if table_exists.is_none() {
        return Ok(());
    }

    let applied_rows = sqlx::query("SELECT version, checksum FROM _sqlx_migrations")
        .fetch_all(pool)
        .await?;

    let mut applied = std::collections::HashMap::with_capacity(applied_rows.len());
    for row in applied_rows {
        let version: i64 = row.try_get("version")?;
        let checksum: Vec<u8> = row.try_get("checksum")?;
        applied.insert(version, checksum);
    }

    for migration in migrator.iter() {
        let Some(stored) = applied.get(&migration.version) else {
            continue;
        };
        if stored.as_slice() == migration.checksum.as_ref() {
            continue;
        }
        let lf_sql = migration.sql.as_str().replace("\r\n", "\n");
        let crlf_sql = lf_sql.replace('\n', "\r\n");
        let lf_sum = Sha384::digest(lf_sql.as_bytes());
        let crlf_sum = Sha384::digest(crlf_sql.as_bytes());
        if stored.as_slice() == lf_sum.as_slice() || stored.as_slice() == crlf_sum.as_slice() {
            sqlx::query("UPDATE _sqlx_migrations SET checksum = ? WHERE version = ?")
                .bind(migration.checksum.as_ref())
                .bind(migration.version)
                .execute(pool)
                .await?;
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconciles_crlf_and_lf_migration_checksums_without_bypassing_tampering() {
        tauri::async_runtime::block_on(async {
            let pool = SqlitePoolOptions::new()
                .max_connections(1)
                .connect("sqlite::memory:")
                .await
                .unwrap();

            run_migrations(&pool).await.unwrap();

            let first = MIGRATOR.iter().next().unwrap();
            let lf_sql = first.sql.as_str().replace("\r\n", "\n");
            let crlf_sql = lf_sql.replace('\n', "\r\n");
            let alt_sum = if first.sql.as_str().contains("\r\n") {
                Sha384::digest(lf_sql.as_bytes()).to_vec()
            } else {
                Sha384::digest(crlf_sql.as_bytes()).to_vec()
            };
            assert_ne!(alt_sum.as_slice(), first.checksum.as_ref());

            sqlx::query("UPDATE _sqlx_migrations SET checksum = ? WHERE version = ?")
                .bind(&alt_sum)
                .bind(first.version)
                .execute(&pool)
                .await
                .unwrap();

            // Must self-heal pure EOL checksum differences.
            run_migrations(&pool).await.unwrap();

            let healed: Vec<u8> =
                sqlx::query_scalar("SELECT checksum FROM _sqlx_migrations WHERE version = ?")
                    .bind(first.version)
                    .fetch_one(&pool)
                    .await
                    .unwrap();
            assert_eq!(healed.as_slice(), first.checksum.as_ref());

            // Must still reject genuinely tampered checksums.
            let tampered = vec![0xABu8; 48];
            sqlx::query("UPDATE _sqlx_migrations SET checksum = ? WHERE version = ?")
                .bind(&tampered)
                .bind(first.version)
                .execute(&pool)
                .await
                .unwrap();

            let err = run_migrations(&pool).await.unwrap_err().to_string();
            assert!(
                err.contains("migrações"),
                "expected migration mismatch error, got: {err}"
            );
            pool.close().await;
        });
    }
}
