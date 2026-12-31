//! Consultas SQLite usadas por backup e restauração.
//!
//! A substituição dos dados acontece numa única transação na conexão viva, sem
//! sobrescrever o arquivo do banco aberto pelo pool.

use crate::error::AppError;
use sqlx::{AssertSqlSafe, Row, SqliteConnection, SqlitePool};
use std::collections::BTreeSet;
use std::path::Path;

const RESTORE_SCHEMA: &str = "mbw_restore";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StoredAsset {
    pub storage_key: String,
    pub sha256: String,
    pub byte_size: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ContentCounts {
    pub books: i64,
    pub chapters: i64,
    pub versions: i64,
}

pub struct BackupRepository<'a> {
    pool: &'a SqlitePool,
}

impl<'a> BackupRepository<'a> {
    pub fn new(pool: &'a SqlitePool) -> Self {
        Self { pool }
    }

    pub async fn counts(&self) -> Result<ContentCounts, AppError> {
        let row = sqlx::query(
            "SELECT
                (SELECT COUNT(*) FROM books WHERE deleted_at IS NULL) AS books,
                (SELECT COUNT(*) FROM chapters WHERE deleted_at IS NULL) AS chapters,
                (SELECT COUNT(*) FROM chapter_versions) AS versions",
        )
        .fetch_one(self.pool)
        .await?;
        Ok(ContentCounts {
            books: row.try_get("books")?,
            chapters: row.try_get("chapters")?,
            versions: row.try_get("versions")?,
        })
    }

    /// Grava um snapshot consistente do banco, inclusive páginas ainda no WAL.
    pub async fn vacuum_into(&self, target: &Path) -> Result<(), AppError> {
        sqlx::query("VACUUM INTO ?1")
            .bind(target.to_string_lossy().to_string())
            .execute(self.pool)
            .await?;
        Ok(())
    }

    pub async fn quick_check(&self) -> Result<String, AppError> {
        Ok(sqlx::query_scalar("PRAGMA quick_check(1)")
            .fetch_one(self.pool)
            .await?)
    }

    /// Bancos do My Book Writer sempre têm o histórico de migrations do SQLx.
    pub async fn has_migration_history(&self) -> Result<bool, AppError> {
        let tables: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM sqlite_master
             WHERE type = 'table' AND name IN ('_sqlx_migrations', 'books')",
        )
        .fetch_one(self.pool)
        .await?;
        if tables < 2 {
            return Ok(false);
        }
        let applied: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM _sqlx_migrations WHERE success = 1")
                .fetch_one(self.pool)
                .await?;
        Ok(applied > 0)
    }

    pub async fn foreign_key_violations(&self) -> Result<usize, AppError> {
        Ok(sqlx::query("PRAGMA foreign_key_check")
            .fetch_all(self.pool)
            .await?
            .len())
    }

    pub async fn list_assets(&self) -> Result<Vec<StoredAsset>, AppError> {
        let rows = sqlx::query(
            "SELECT storage_key, sha256, byte_size
             FROM image_assets
             WHERE status = 'active'
             ORDER BY storage_key",
        )
        .fetch_all(self.pool)
        .await?;
        rows.into_iter()
            .map(|row| {
                Ok(StoredAsset {
                    storage_key: row.try_get("storage_key")?,
                    sha256: row.try_get("sha256")?,
                    byte_size: row.try_get("byte_size")?,
                })
            })
            .collect()
    }
}

/// Substitui todas as tabelas de `main` pelo conteúdo do banco preparado.
///
/// O banco preparado precisa estar migrado para o mesmo esquema. Qualquer erro
/// desfaz a transação e mantém os dados atuais. A conexão deve ser descartada
/// pelo chamador se `cleanup_restore` falhar.
pub async fn replace_all_from(conn: &mut SqliteConnection, source: &Path) -> Result<(), AppError> {
    sqlx::query("ATTACH DATABASE ?1 AS mbw_restore")
        .bind(source.to_string_lossy().to_string())
        .execute(&mut *conn)
        .await?;
    sqlx::query("PRAGMA foreign_keys = OFF")
        .execute(&mut *conn)
        .await?;
    sqlx::query("BEGIN IMMEDIATE").execute(&mut *conn).await?;
    match copy_tables(conn).await {
        Ok(()) => {
            sqlx::query("COMMIT").execute(&mut *conn).await?;
            Ok(())
        }
        Err(error) => {
            sqlx::query("ROLLBACK").execute(&mut *conn).await?;
            Err(error)
        }
    }
}

/// Restaura o estado padrão da conexão após `replace_all_from`.
pub async fn cleanup_restore(conn: &mut SqliteConnection) -> Result<(), AppError> {
    sqlx::query("PRAGMA foreign_keys = ON")
        .execute(&mut *conn)
        .await?;
    let attached: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM pragma_database_list WHERE name = ?1")
            .bind(RESTORE_SCHEMA)
            .fetch_one(&mut *conn)
            .await?;
    if attached > 0 {
        sqlx::query("DETACH DATABASE mbw_restore")
            .execute(&mut *conn)
            .await?;
    }
    Ok(())
}

async fn copy_tables(conn: &mut SqliteConnection) -> Result<(), AppError> {
    let tables = user_tables(conn, "main").await?;
    let source_tables: BTreeSet<String> = user_tables(conn, RESTORE_SCHEMA)
        .await?
        .into_iter()
        .collect();
    // Triggers alterariam dados copiados (ex.: revisão marcada para reconferência).
    let triggers: Vec<(String, String)> = sqlx::query_as(
        "SELECT name, sql FROM main.sqlite_master WHERE type = 'trigger' AND sql IS NOT NULL",
    )
    .fetch_all(&mut *conn)
    .await?;
    for (name, _) in &triggers {
        sqlx::query(AssertSqlSafe(format!("DROP TRIGGER main.{}", quote(name))))
            .execute(&mut *conn)
            .await?;
    }
    for table in &tables {
        if !source_tables.contains(table) {
            return Err(schema_mismatch(table));
        }
        let columns = table_columns(conn, "main", table).await?;
        if columns != table_columns(conn, RESTORE_SCHEMA, table).await? {
            return Err(schema_mismatch(table));
        }
        let list = columns
            .iter()
            .map(|c| quote(c))
            .collect::<Vec<_>>()
            .join(", ");
        let name = quote(table);
        sqlx::query(AssertSqlSafe(format!("DELETE FROM main.{name}")))
            .execute(&mut *conn)
            .await?;
        sqlx::query(AssertSqlSafe(format!(
            "INSERT INTO main.{name} ({list}) SELECT {list} FROM {RESTORE_SCHEMA}.{name}"
        )))
        .execute(&mut *conn)
        .await?;
    }
    for (_, sql) in &triggers {
        sqlx::query(AssertSqlSafe(sql.clone()))
            .execute(&mut *conn)
            .await?;
    }
    let violations = sqlx::query("PRAGMA main.foreign_key_check")
        .fetch_all(&mut *conn)
        .await?
        .len();
    if violations > 0 {
        return Err(AppError::Backup(format!(
            "O backup possui {violations} referência(s) inválida(s) entre registros e não foi aplicado."
        )));
    }
    Ok(())
}

async fn user_tables(conn: &mut SqliteConnection, schema: &str) -> Result<Vec<String>, AppError> {
    let query = match schema {
        "main" => {
            "SELECT name FROM main.sqlite_master
             WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '_sqlx_migrations'
             ORDER BY name"
        }
        RESTORE_SCHEMA => {
            "SELECT name FROM mbw_restore.sqlite_master
             WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> '_sqlx_migrations'
             ORDER BY name"
        }
        _ => return Err(schema_mismatch(schema)),
    };
    Ok(sqlx::query_scalar(query).fetch_all(&mut *conn).await?)
}

async fn table_columns(
    conn: &mut SqliteConnection,
    schema: &str,
    table: &str,
) -> Result<Vec<String>, AppError> {
    Ok(
        sqlx::query_scalar("SELECT name FROM pragma_table_info(?1, ?2) ORDER BY cid")
            .bind(table)
            .bind(schema)
            .fetch_all(&mut *conn)
            .await?,
    )
}

fn quote(identifier: &str) -> String {
    format!("\"{}\"", identifier.replace('"', "\"\""))
}

fn schema_mismatch(table: &str) -> AppError {
    eprintln!("Backup restore: schema mismatch on table {table}");
    AppError::Backup(
        "A estrutura do backup não corresponde à desta versão do aplicativo. Nada foi alterado."
            .into(),
    )
}
