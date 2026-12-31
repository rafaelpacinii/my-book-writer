use super::guard::OperationGuard;
use super::package::{DATABASE_ENTRY, MANIFEST_ENTRY};
use super::{assets, staging, BackupService};
use crate::error::AppError;
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::borrow::Cow;
use std::fs;
use std::io::{Read, Write};
use std::path::Path;
use tempfile::{tempdir, TempDir};

const PROFILE: &str = "019213bc-0000-7000-8000-000000000001";
const IMAGE_KEY: &str = "images/book-1/asset-1.png";
const IMAGE: &[u8] = b"\x89PNG synthetic image bytes for backup tests";

fn run<F: std::future::Future<Output = ()>>(future: F) {
    tauri::async_runtime::block_on(future)
}

async fn open_pool(path: &Path) -> SqlitePool {
    let options = SqliteConnectOptions::new()
        .filename(path)
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .foreign_keys(true);
    SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(options)
        .await
        .unwrap()
}

/// Instalação isolada equivalente à do app: WAL, FKs e migrations reais.
async fn live() -> (TempDir, SqlitePool) {
    let dir = tempdir().unwrap();
    let pool = open_pool(&dir.path().join("my_book_writer.db")).await;
    staging::MIGRATOR.run(&pool).await.unwrap();
    (dir, pool)
}

async fn add_book(pool: &SqlitePool, id: &str, title: &str) {
    sqlx::query(
        "INSERT INTO books (id, profile_id, format_id, font_preset_id, title, author_name,
            position, font_size_pt, line_height_ratio, margin_top_um, margin_bottom_um,
            margin_left_um, margin_right_um, created_at, updated_at)
         VALUES (?1, ?2, 'fmt-br-14x21', 'font-eb-garamond', ?3, 'Autora', 0, 11.0, 1.4,
            20000, 20000, 20000, 20000, datetime('now'), datetime('now'))",
    )
    .bind(id)
    .bind(PROFILE)
    .bind(title)
    .execute(pool)
    .await
    .unwrap();
}

async fn add_image(pool: &SqlitePool, dir: &Path, book_id: &str, key: &str, bytes: &[u8]) {
    sqlx::query(
        "INSERT INTO image_assets (
            id, profile_id, book_id, asset_kind, owner_kind, owner_id, status, orientation,
            original_filename, storage_key, mime_type,
            width_px, height_px, byte_size, sha256, created_at, updated_at
        ) VALUES (
            ?1, ?2, ?3, 'cover', 'book', ?3, 'active', 1,
            'capa.png', ?4, 'image/png',
            10, 10, ?5, ?6, datetime('now'), datetime('now')
        )",
    )
    .bind(format!("asset-{key}"))
    .bind(PROFILE)
    .bind(book_id)
    .bind(key)
    .bind(bytes.len() as i64)
    .bind(assets::sha256_hex(bytes))
    .execute(pool)
    .await
    .unwrap();
    let path = dir.join(key);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, bytes).unwrap();
}

async fn titles(pool: &SqlitePool) -> Vec<String> {
    sqlx::query_scalar("SELECT title FROM books ORDER BY title")
        .fetch_all(pool)
        .await
        .unwrap()
}

async fn trigger_count(pool: &SqlitePool) -> i64 {
    sqlx::query_scalar("SELECT COUNT(*) FROM sqlite_master WHERE type = 'trigger'")
        .fetch_one(pool)
        .await
        .unwrap()
}

fn message(error: AppError) -> String {
    error.to_string()
}

#[test]
fn round_trip_restores_database_and_images_with_open_pool() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Original").await;
        add_image(&pool, dir.path(), "book-1", IMAGE_KEY, IMAGE).await;
        let triggers = trigger_count(&pool).await;
        let service = BackupService::new(&pool, dir.path());

        let out = tempdir().unwrap();
        let destination = out.path().join("copia.mbwbackup");
        let exported = service.export_to(&destination).await.unwrap();
        assert_eq!((exported.assets_count, exported.missing_assets), (1, 0));
        assert!(!out.path().join("copia.mbwbackup.partial").exists());

        add_book(&pool, "book-2", "Depois do backup").await;
        sqlx::query("UPDATE books SET title = 'Alterado' WHERE id = 'book-1'")
            .execute(&pool)
            .await
            .unwrap();
        fs::remove_file(dir.path().join(IMAGE_KEY)).unwrap();

        let restored = service.import_from(&destination).await.unwrap();
        assert_eq!(restored.books_count, 1);
        assert_eq!((restored.assets_restored, restored.missing_assets), (1, 0));
        assert_eq!(titles(&pool).await, vec!["Original"]);
        assert_eq!(fs::read(dir.path().join(IMAGE_KEY)).unwrap(), IMAGE);
        assert_eq!(trigger_count(&pool).await, triggers);
        assert!(Path::new(&restored.emergency_backup_path).is_file());

        // Pool continua íntegro: FKs ativas e novas escritas funcionam.
        add_book(&pool, "book-3", "Nova escrita").await;
        let fk: i64 = sqlx::query_scalar("PRAGMA foreign_keys")
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(fk, 1);

        // O backup de emergência devolve o estado anterior à restauração.
        let emergency = restored.emergency_backup_path.clone();
        service.import_from(Path::new(&emergency)).await.unwrap();
        assert_eq!(titles(&pool).await, vec!["Alterado", "Depois do backup"]);
    });
}

#[test]
fn export_reports_missing_and_corrupted_images() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Livro").await;
        add_image(&pool, dir.path(), "book-1", IMAGE_KEY, IMAGE).await;
        add_image(&pool, dir.path(), "book-1", "images/book-1/b.png", IMAGE).await;
        fs::remove_file(dir.path().join(IMAGE_KEY)).unwrap();
        fs::write(dir.path().join("images/book-1/b.png"), b"tampered").unwrap();

        let out = tempdir().unwrap();
        let destination = out.path().join("b.mbwbackup");
        let result = BackupService::new(&pool, dir.path())
            .export_to(&destination)
            .await
            .unwrap();
        assert_eq!((result.assets_count, result.missing_assets), (0, 2));
    });
}

#[test]
fn export_failure_leaves_no_partial_file() {
    run(async {
        let (dir, pool) = live().await;
        let destination = dir.path().join("inexistente/copia.mbwbackup");
        let error = BackupService::new(&pool, dir.path())
            .export_to(&destination)
            .await
            .unwrap_err();
        assert!(matches!(error, AppError::Backup(_)));
        assert!(!dir.path().join("inexistente").exists());
    });
}

#[test]
fn rejects_sqlite_that_is_not_from_the_app() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Preservado").await;
        let foreign = dir.path().join("outro.sqlite");
        let other = open_pool(&foreign).await;
        sqlx::query("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)")
            .execute(&other)
            .await
            .unwrap();
        other.close().await;

        let error = BackupService::new(&pool, dir.path())
            .import_from(&foreign)
            .await
            .unwrap_err();
        assert!(message(error).contains("não é um backup do My Book Writer"));
        assert_eq!(titles(&pool).await, vec!["Preservado"]);
        assert!(!dir.path().join("backups").exists());
    });
}

#[test]
fn rejects_random_file() {
    run(async {
        let (dir, pool) = live().await;
        let fake = dir.path().join("fake.sqlite");
        fs::write(&fake, b"not a sqlite file content here at all").unwrap();
        let error = BackupService::new(&pool, dir.path())
            .import_from(&fake)
            .await
            .unwrap_err();
        assert!(matches!(error, AppError::Backup(_)));
    });
}

#[test]
fn rejects_backup_from_newer_app_version() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Preservado").await;
        let source_dir = tempdir().unwrap();
        let source = source_dir.path().join("novo.sqlite");
        let newer = open_pool(&source).await;
        staging::MIGRATOR.run(&newer).await.unwrap();
        sqlx::query(
            "INSERT INTO _sqlx_migrations (version, description, success, checksum, execution_time)
             VALUES (99991231000000, 'future', 1, X'00', 0)",
        )
        .execute(&newer)
        .await
        .unwrap();
        sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
            .execute(&newer)
            .await
            .unwrap();
        newer.close().await;

        let error = BackupService::new(&pool, dir.path())
            .import_from(&source)
            .await
            .unwrap_err();
        assert!(message(error).contains("versão mais recente"));
        assert_eq!(titles(&pool).await, vec!["Preservado"]);
    });
}

#[test]
fn upgrades_legacy_sqlite_backup_from_older_schema() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-atual", "Atual").await;
        let source_dir = tempdir().unwrap();
        let source = source_dir.path().join("antigo.sqlite");
        let old = open_pool(&source).await;
        let mut migrator = sqlx::migrate!("./migrations");
        migrator.migrations = Cow::Owned(migrator.migrations[..3].to_vec());
        migrator.run(&old).await.unwrap();
        add_book(&old, "book-antigo", "Livro antigo").await;
        sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
            .execute(&old)
            .await
            .unwrap();
        old.close().await;

        let restored = BackupService::new(&pool, dir.path())
            .import_from(&source)
            .await
            .unwrap();
        assert_eq!(restored.books_count, 1);
        assert_eq!(titles(&pool).await, vec!["Livro antigo"]);
    });
}

#[test]
fn rejects_backup_with_broken_references() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Preservado").await;
        let source_dir = tempdir().unwrap();
        let source = source_dir.path().join("quebrado.sqlite");
        let broken = open_pool(&source).await;
        staging::MIGRATOR.run(&broken).await.unwrap();
        let mut conn = broken.acquire().await.unwrap();
        sqlx::query("PRAGMA foreign_keys = OFF")
            .execute(&mut *conn)
            .await
            .unwrap();
        sqlx::query(
            "INSERT INTO image_assets (
                id, profile_id, book_id, asset_kind, owner_kind, owner_id, status, orientation,
                original_filename, storage_key, mime_type,
                width_px, height_px, byte_size, sha256, created_at, updated_at
            ) VALUES (
                'x', ?1, 'livro-inexistente', 'cover', 'book', 'livro-inexistente', 'active', 1,
                'a.png', 'images/x.png', 'image/png',
                1, 1, 1, 'aa', '', ''
            )",
        )
        .bind(PROFILE)
        .execute(&mut *conn)
        .await
        .unwrap();
        drop(conn);
        sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
            .execute(&broken)
            .await
            .unwrap();
        broken.close().await;

        let error = BackupService::new(&pool, dir.path())
            .import_from(&source)
            .await
            .unwrap_err();
        assert!(message(error).contains("referência(s) inválida(s)"));
        assert_eq!(titles(&pool).await, vec!["Preservado"]);
    });
}

#[test]
fn rejects_package_with_tampered_image_before_changing_data() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Original").await;
        add_image(&pool, dir.path(), "book-1", IMAGE_KEY, IMAGE).await;
        let service = BackupService::new(&pool, dir.path());
        let out = tempdir().unwrap();
        let good = out.path().join("bom.mbwbackup");
        service.export_to(&good).await.unwrap();
        let bad = out.path().join("ruim.mbwbackup");
        rewrite_package(&good, &bad, |name, bytes| {
            if name.starts_with("assets/") {
                bytes.iter_mut().for_each(|b| *b = b.wrapping_add(1));
            }
        });
        sqlx::query("UPDATE books SET title = 'Atual'")
            .execute(&pool)
            .await
            .unwrap();

        let error = service.import_from(&bad).await.unwrap_err();
        assert!(message(error).contains("SHA-256"));
        assert_eq!(titles(&pool).await, vec!["Atual"]);
        assert!(!dir.path().join("backups").exists());
    });
}

#[test]
fn rejects_package_missing_database_entry() {
    run(async {
        let (dir, pool) = live().await;
        let service = BackupService::new(&pool, dir.path());
        let out = tempdir().unwrap();
        let good = out.path().join("bom.mbwbackup");
        service.export_to(&good).await.unwrap();
        let bad = out.path().join("sem-banco.mbwbackup");
        rewrite_package_filtered(&good, &bad, |name| name != DATABASE_ENTRY);
        let error = service.import_from(&bad).await.unwrap_err();
        assert!(message(error).contains("corrompido"));
    });
}

#[test]
fn rejects_concurrent_backup_operations() {
    run(async {
        let (dir, pool) = live().await;
        let _held = OperationGuard::acquire(dir.path()).unwrap();
        let error = BackupService::new(&pool, dir.path())
            .export_to(&dir.path().join("x.mbwbackup"))
            .await
            .unwrap_err();
        assert!(message(error).contains("em andamento"));
    });
}

#[test]
fn keeps_only_recent_emergency_backups() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Livro").await;
        let service = BackupService::new(&pool, dir.path());
        let out = tempdir().unwrap();
        let package = out.path().join("p.mbwbackup");
        service.export_to(&package).await.unwrap();
        for _ in 0..5 {
            service.import_from(&package).await.unwrap();
        }
        let count = fs::read_dir(dir.path().join("backups")).unwrap().count();
        assert_eq!(count, super::EMERGENCY_KEEP);
    });
}

#[test]
fn stats_propagate_database_errors() {
    run(async {
        let dir = tempdir().unwrap();
        let pool = open_pool(&dir.path().join("my_book_writer.db")).await;
        let error = BackupService::new(&pool, dir.path())
            .get_database_stats()
            .await
            .unwrap_err();
        assert!(matches!(error, AppError::Backup(_)));
    });
}

#[test]
fn stats_count_live_content() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-1", "Livro").await;
        let stats = BackupService::new(&pool, dir.path())
            .get_database_stats()
            .await
            .unwrap();
        assert_eq!((stats.books_count, stats.chapters_count), (1, 0));
        assert!(stats.file_size_bytes > 0);
    });
}

#[test]
fn unsafe_storage_keys_are_rejected() {
    for key in [
        "../evil.png",
        "images/../../evil",
        "/etc/passwd",
        "images\\a.png",
        "C:/x",
        "outro/a.png",
    ] {
        assert!(assets::safe_relative(key).is_err(), "{key}");
    }
    assert!(assets::safe_relative("images/codex/a.png").is_ok());
}

fn rewrite_package(source: &Path, target: &Path, mut edit: impl FnMut(&str, &mut Vec<u8>)) {
    let mut archive = zip::ZipArchive::new(fs::File::open(source).unwrap()).unwrap();
    let mut writer = zip::ZipWriter::new(fs::File::create(target).unwrap());
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index).unwrap();
        let name = entry.name().unwrap().to_string();
        let mut bytes = Vec::new();
        entry.read_to_end(&mut bytes).unwrap();
        edit(&name, &mut bytes);
        writer
            .start_file(name, zip::write::SimpleFileOptions::default())
            .unwrap();
        writer.write_all(&bytes).unwrap();
    }
    writer.finish().unwrap();
}

fn rewrite_package_filtered(source: &Path, target: &Path, keep: impl Fn(&str) -> bool) {
    let mut archive = zip::ZipArchive::new(fs::File::open(source).unwrap()).unwrap();
    let mut writer = zip::ZipWriter::new(fs::File::create(target).unwrap());
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index).unwrap();
        let name = entry.name().unwrap().to_string();
        if !keep(&name) {
            continue;
        }
        let mut bytes = Vec::new();
        entry.read_to_end(&mut bytes).unwrap();
        writer
            .start_file(name, zip::write::SimpleFileOptions::default())
            .unwrap();
        writer.write_all(&bytes).unwrap();
    }
    writer.finish().unwrap();
    assert!(MANIFEST_ENTRY != DATABASE_ENTRY);
}

#[test]
fn restore_pre_series_codex_preserves_origin_and_event_ids() {
    run(async {
        let (dir, pool) = live().await;
        let source_dir = tempdir().unwrap();
        let source = source_dir.path().join("volumes.sqlite");
        let old = open_pool(&source).await;
        let mut migrator = sqlx::migrate!("./migrations");
        migrator.migrations = Cow::Owned(
            migrator
                .iter()
                .filter(|migration| migration.version < 20261226020000)
                .cloned()
                .collect(),
        );
        migrator.run(&old).await.unwrap();
        add_book(&old, "volume", "Primeiro").await;
        sqlx::query(
            "INSERT INTO book_series(id, profile_id, name, position, created_at, updated_at)
            VALUES ('saga', ?, 'Saga', 0, datetime('now'), datetime('now'))",
        )
        .bind(PROFILE)
        .execute(&old)
        .await
        .unwrap();
        sqlx::query("UPDATE books SET series_id='saga', series_volume=1 WHERE id='volume'")
            .execute(&old)
            .await
            .unwrap();
        sqlx::query("INSERT INTO codex_entities(id, profile_id, book_id, kind, name, position, created_at, updated_at)
            VALUES ('hero', ?, 'volume', 'character', 'Maria', 0, datetime('now'), datetime('now'))")
            .bind(PROFILE).execute(&old).await.unwrap();
        sqlx::query("INSERT INTO timeline_events(id, profile_id, book_id, title, event_order, created_at, updated_at)
            VALUES ('arrival', ?, 'volume', 'Chegada', 0, datetime('now'), datetime('now'))")
            .bind(PROFILE).execute(&old).await.unwrap();
        sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
            .execute(&old)
            .await
            .unwrap();
        old.close().await;
        BackupService::new(&pool, dir.path())
            .import_from(&source)
            .await
            .unwrap();
        let count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM codex_entities e JOIN timeline_events t
            ON t.series_id=e.series_id AND t.origin_book_id=e.origin_book_id WHERE e.id='hero'
            AND t.id='arrival' AND e.origin_book_id='volume' AND e.series_id='saga'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(count, 1);
        assert!(sqlx::query("PRAGMA foreign_key_check")
            .fetch_all(&pool)
            .await
            .unwrap()
            .is_empty());
    });
}

#[test]
fn round_trip_preserves_codex_context_and_resume_tables() {
    run(async {
        let (dir, pool) = live().await;
        add_book(&pool, "book-ctx", "Livro Contextual").await;
        sqlx::query(
            "INSERT INTO chapters (id, book_id, title, position, content_json, created_at, updated_at)
             VALUES ('ch-ctx', 'book-ctx', 'Cap 1', 0, '{\"type\":\"doc\",\"blocks\":[]}', datetime('now'), datetime('now'))",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO codex_entities (id, profile_id, book_id, kind, name, position, created_at, updated_at)
             VALUES ('ent-ctx', ?1, 'book-ctx', 'character', 'Helena', 0, datetime('now'), datetime('now'))",
        )
        .bind(PROFILE)
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO codex_entity_work_links (id, profile_id, entity_id, book_id, series_id, created_at)
             VALUES ('wl-1', ?1, 'ent-ctx', 'book-ctx', NULL, datetime('now'))",
        )
        .bind(PROFILE)
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO codex_entity_views (profile_id, entity_id, last_viewed_at, view_count, last_project_kind, last_project_id)
             VALUES (?1, 'ent-ctx', '2026-12-27T12:00:00Z', 3, 'book', 'book-ctx')",
        )
        .bind(PROFILE)
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO book_writing_resume (profile_id, book_id, chapter_id, scroll_offset, view_mode, last_opened_at, updated_at)
             VALUES (?1, 'book-ctx', 'ch-ctx', 240, 'paged', '2026-12-27T12:05:00Z', '2026-12-27T12:05:00Z')",
        )
        .bind(PROFILE)
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO codex_panel_preferences (profile_id, is_open_by_default, panel_width, density, shortcut, secondary_fields_json, updated_at)
             VALUES (?1, 1, 360, 'editorial', 'Ctrl+Alt+C', '{\"character\":[\"Idade\"]}', '2026-12-27T12:05:00Z')",
        )
        .bind(PROFILE)
        .execute(&pool)
        .await
        .unwrap();

        let service = BackupService::new(&pool, dir.path());
        let out = tempdir().unwrap();
        let pkg = out.path().join("ctx.mbwbackup");
        service.export_to(&pkg).await.unwrap();

        sqlx::query("DELETE FROM codex_entity_work_links")
            .execute(&pool)
            .await
            .unwrap();
        sqlx::query("DELETE FROM codex_entity_views")
            .execute(&pool)
            .await
            .unwrap();
        sqlx::query("DELETE FROM book_writing_resume")
            .execute(&pool)
            .await
            .unwrap();
        sqlx::query("DELETE FROM codex_panel_preferences")
            .execute(&pool)
            .await
            .unwrap();

        service.import_from(&pkg).await.unwrap();

        let wl: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM codex_entity_work_links WHERE id='wl-1'")
                .fetch_one(&pool)
                .await
                .unwrap();
        let vw: i64 = sqlx::query_scalar(
            "SELECT view_count FROM codex_entity_views WHERE entity_id='ent-ctx'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let rs: i64 = sqlx::query_scalar(
            "SELECT scroll_offset FROM book_writing_resume WHERE book_id='book-ctx'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let pw: i64 = sqlx::query_scalar(
            "SELECT panel_width FROM codex_panel_preferences WHERE profile_id=?1",
        )
        .bind(PROFILE)
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!((wl, vw, rs, pw), (1, 3, 240, 360));
    });
}
