use crate::domain::image_asset::{
    AttachAssetReferenceInput, CommitAssetInput, DetachAssetReferenceInput, ReadAssetMediaInput,
    StageAssetInput,
};
use crate::services::asset_media;
use crate::services::backup_service::BackupService;
use crate::services::book_service::BookService;
use crate::services::image_asset_service::ImageAssetService;
use base64::{engine::general_purpose::STANDARD, Engine};
use image::{DynamicImage, GenericImageView, ImageFormat};
use serde_json::json;
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions};
use sqlx::SqlitePool;
use std::fs;
use std::io::Cursor;
use tempfile::tempdir;

fn run<F: std::future::Future<Output = ()>>(future: F) {
    tauri::async_runtime::block_on(future);
}

async fn setup_db() -> (tempfile::TempDir, SqlitePool, String, String, String) {
    let dir = tempdir().unwrap();
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .unwrap();
    sqlx::migrate!("./migrations").run(&pool).await.unwrap();
    let (profile, format, font): (String, String, String) = sqlx::query_as(
        "SELECT p.id, f.id, t.id FROM local_profiles p, book_formats f, font_presets t LIMIT 1",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    (dir, pool, profile, format, font)
}

fn png_bytes(width: u32, height: u32) -> Vec<u8> {
    let mut out = Cursor::new(Vec::new());
    DynamicImage::new_rgb8(width, height)
        .write_to(&mut out, ImageFormat::Png)
        .unwrap();
    out.into_inner()
}

/// Gera um JPEG válido `width x height` com segmento APP1 EXIF Orientation.
fn jpeg_with_exif_orientation(width: u32, height: u32, orientation: u16) -> Vec<u8> {
    let mut jpeg = Cursor::new(Vec::new());
    DynamicImage::new_rgb8(width, height)
        .write_to(&mut jpeg, ImageFormat::Jpeg)
        .unwrap();
    let raw = jpeg.into_inner();
    assert_eq!(&raw[0..2], &[0xFF, 0xD8]);

    // TIFF little-endian com 1 IFD entry: tag 0x0112 (Orientation), type SHORT (3), count 1.
    let mut exif = Vec::new();
    exif.extend_from_slice(b"Exif\0\0");
    exif.extend_from_slice(b"II"); // little-endian
    exif.extend_from_slice(&42u16.to_le_bytes());
    exif.extend_from_slice(&8u32.to_le_bytes()); // offset do IFD0
    exif.extend_from_slice(&1u16.to_le_bytes()); // 1 entrada
    exif.extend_from_slice(&0x0112u16.to_le_bytes()); // tag Orientation
    exif.extend_from_slice(&3u16.to_le_bytes()); // type SHORT
    exif.extend_from_slice(&1u32.to_le_bytes()); // count
    exif.extend_from_slice(&orientation.to_le_bytes()); // value
    exif.extend_from_slice(&0u16.to_le_bytes()); // padding
    exif.extend_from_slice(&0u32.to_le_bytes()); // próximo IFD = 0

    let seg_len = (exif.len() + 2) as u16;
    let mut out = Vec::with_capacity(raw.len() + exif.len() + 4);
    out.extend_from_slice(&raw[0..2]); // SOI
    out.extend_from_slice(&[0xFF, 0xE1]); // APP1
    out.extend_from_slice(&seg_len.to_be_bytes());
    out.extend_from_slice(&exif);
    out.extend_from_slice(&raw[2..]);
    out
}

#[test]
fn migration_upgrades_legacy_covers_and_gallery_with_references() {
    run(async {
        let mig_dir = tempdir().unwrap();
        for entry in fs::read_dir("migrations").unwrap() {
            let entry = entry.unwrap();
            let name = entry.file_name().to_string_lossy().to_string();
            if name.as_str() < "20261231010000_shared_assets_c05.sql" {
                fs::copy(entry.path(), mig_dir.path().join(name)).unwrap();
            }
        }
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::migrate::Migrator::new(mig_dir.path())
            .await
            .unwrap()
            .run(&pool)
            .await
            .unwrap();
        let (profile, format, font): (String, String, String) = sqlx::query_as(
            "SELECT p.id, f.id, t.id FROM local_profiles p, book_formats f, font_presets t LIMIT 1",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let book = BookService::new(&pool)
            .create_book(
                serde_json::from_value(json!({
                    "profile_id": profile, "format_id": format,
                    "font_preset_id": font, "title": "Obra antiga", "author_name": "Autora"
                }))
                .unwrap(),
            )
            .await
            .unwrap();
        sqlx::query("INSERT INTO codex_entities (id,profile_id,book_id,universe_id,kind,name,tags_json,position,created_at,updated_at) VALUES ('ent-old',?,?,NULL,'character','Irene','[]',0,datetime('now'),datetime('now'))")
            .bind(&profile).bind(&book.id).execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO image_assets (id,book_id,original_filename,storage_key,mime_type,width_px,height_px,byte_size,sha256,created_at) VALUES ('cov-old',?,'capa.png','images/cov-old.png','image/png',10,10,10,'h1',datetime('now'))")
            .bind(&book.id).execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO image_assets (id,codex_entity_id,original_filename,storage_key,mime_type,width_px,height_px,byte_size,sha256,created_at) VALUES ('gal-old','ent-old','retrato.png','images/codex/gal-old.png','image/png',12,12,12,'h2',datetime('now'))")
            .execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO codex_entity_images (id,entity_id,image_asset_id,is_primary,position,created_at,updated_at) VALUES ('cei-old','ent-old','gal-old',1,0,datetime('now'),datetime('now'))")
            .execute(&pool).await.unwrap();

        sqlx::migrate!("./migrations").run(&pool).await.unwrap();

        let (cov_profile, cov_kind, cov_owner, cov_status, cov_orient): (String, String, String, String, i64) =
            sqlx::query_as("SELECT profile_id, asset_kind, owner_kind, status, orientation FROM image_assets WHERE id='cov-old'")
                .fetch_one(&pool).await.unwrap();
        assert_eq!(cov_profile, profile);
        assert_eq!(cov_kind, "cover");
        assert_eq!(cov_owner, "book");
        assert_eq!(cov_status, "active");
        assert_eq!(cov_orient, 1);

        let refs: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM asset_references")
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(refs, 2);
        let fk_errors = sqlx::query("PRAGMA foreign_key_check")
            .fetch_all(&pool)
            .await
            .unwrap()
            .len();
        assert_eq!(fk_errors, 0);
    });
}

#[test]
fn validates_magic_bytes_and_preserves_exif_orientation_6() {
    run(async {
        let (dir, pool, profile, _, _) = setup_db().await;
        let service = ImageAssetService::new(&pool, dir.path());

        // HTML disfarçado de PNG é rejeitado.
        let fake = asset_media::encode_data_url(b"<html>bad</html>", "image/png");
        assert!(service
            .stage_asset(StageAssetInput {
                profile_id: profile.clone(),
                asset_kind: "cover".into(),
                owner_kind: "draft_session".into(),
                owner_id: "d-1".into(),
                original_filename: "fake.png".into(),
                data_base64: fake,
            })
            .await
            .is_err());

        // JPEG 4x2 com Orientation=6 -> dimensões orientadas 2x4, original intacto.
        let raw_jpeg = jpeg_with_exif_orientation(4, 2, 6);
        let expected_hash = asset_media::sha256_hex(&raw_jpeg);
        let staged = service
            .stage_asset(StageAssetInput {
                profile_id: profile.clone(),
                asset_kind: "cover".into(),
                owner_kind: "draft_session".into(),
                owner_id: "d-exif".into(),
                original_filename: "foto.jpg".into(),
                data_base64: asset_media::encode_data_url(&raw_jpeg, "image/jpeg"),
            })
            .await
            .unwrap();
        assert_eq!(staged.asset.orientation, 6);
        assert_eq!(staged.asset.width_px, 2);
        assert_eq!(staged.asset.height_px, 4);
        assert_eq!(staged.asset.sha256, expected_hash);

        let disk_bytes = fs::read(dir.path().join(&staged.asset.storage_key)).unwrap();
        assert_eq!(disk_bytes, raw_jpeg);

        let thumb_url = service
            .read_asset_media(ReadAssetMediaInput {
                profile_id: profile,
                asset_id: staged.asset.id,
                variant: "thumbnail".into(),
            })
            .await
            .unwrap();
        let thumb_b64 = thumb_url.split_once(',').unwrap().1;
        let thumb_bytes = STANDARD.decode(thumb_b64).unwrap();
        let thumb_img = image::load_from_memory(&thumb_bytes).unwrap();
        assert_eq!(thumb_img.dimensions(), (2, 4));
    });
}

#[test]
fn staging_is_isolated_cancelable_and_recovers_orphans() {
    run(async {
        let (dir, pool, profile_a, _, _) = setup_db().await;
        sqlx::query("INSERT INTO local_profiles (id, display_name, created_at, updated_at) VALUES ('profile-b', 'Outro', datetime('now'), datetime('now'))")
            .execute(&pool).await.unwrap();
        let service = ImageAssetService::new(&pool, dir.path());
        let data = asset_media::encode_data_url(&png_bytes(6, 4), "image/png");

        let staged = service
            .stage_asset(StageAssetInput {
                profile_id: profile_a.clone(),
                asset_kind: "sheet_draft".into(),
                owner_kind: "draft_session".into(),
                owner_id: "sess-a".into(),
                original_filename: "rascunho.png".into(),
                data_base64: data.clone(),
            })
            .await
            .unwrap();
        assert!(staged
            .asset
            .storage_key
            .starts_with(&format!("staging/assets/{profile_a}/draft_session/sess-a/")));

        // Isolamento estrito entre perfis.
        assert!(service
            .get_shared_asset("profile-b", &staged.asset.id)
            .await
            .unwrap()
            .is_none());
        assert!(!service
            .cancel_staged_asset("profile-b", &staged.asset.id)
            .await
            .unwrap());
        assert!(service
            .read_asset_media(ReadAssetMediaInput {
                profile_id: "profile-b".into(),
                asset_id: staged.asset.id.clone(),
                variant: "original".into(),
            })
            .await
            .is_err());

        // Cancelamento limpa banco e disco.
        assert!(service
            .cancel_staged_asset(&profile_a, &staged.asset.id)
            .await
            .unwrap());
        assert!(!dir.path().join(&staged.asset.storage_key).exists());

        // Simula rascunho órfão de crash anterior.
        let orphan = service
            .stage_asset(StageAssetInput {
                profile_id: profile_a.clone(),
                asset_kind: "temp".into(),
                owner_kind: "draft_session".into(),
                owner_id: "sess-crash".into(),
                original_filename: "orfao.png".into(),
                data_base64: data,
            })
            .await
            .unwrap();
        let cleaned = service
            .cleanup_orphaned_staging(Some(&profile_a), 0)
            .await
            .unwrap();
        assert_eq!(cleaned.removed_records, 1);
        assert_eq!(cleaned.removed_files, 1);
        assert!(!dir.path().join(&orphan.asset.storage_key).exists());
    });
}

#[test]
fn shared_original_survives_detach_until_last_reference_is_removed() {
    run(async {
        let (dir, pool, profile, format, font) = setup_db().await;
        let book = BookService::new(&pool)
            .create_book(
                serde_json::from_value(json!({
                    "profile_id": profile, "format_id": format,
                    "font_preset_id": font, "title": "Atlas", "author_name": "Autora"
                }))
                .unwrap(),
            )
            .await
            .unwrap();
        sqlx::query("INSERT INTO codex_entities (id,profile_id,book_id,universe_id,kind,name,tags_json,position,created_at,updated_at) VALUES ('ent-map',?,?,NULL,'location','Ilha','[]',0,datetime('now'),datetime('now'))")
            .bind(&profile).bind(&book.id).execute(&pool).await.unwrap();

        let service = ImageAssetService::new(&pool, dir.path());
        let data = asset_media::encode_data_url(&png_bytes(10, 8), "image/png");
        let staged = service
            .stage_asset(StageAssetInput {
                profile_id: profile.clone(),
                asset_kind: "map".into(),
                owner_kind: "draft_session".into(),
                owner_id: "map-draft".into(),
                original_filename: "ilha.png".into(),
                data_base64: data,
            })
            .await
            .unwrap();
        let committed = service
            .commit_staged_asset(CommitAssetInput {
                profile_id: profile.clone(),
                asset_id: staged.asset.id.clone(),
                target_owner_kind: Some("book".into()),
                target_owner_id: Some(book.id.clone()),
                asset_kind: Some("map".into()),
                role: Some("cover".into()),
            })
            .await
            .unwrap();
        assert_eq!(committed.asset.status, "active");
        assert_eq!(committed.reference_count, 1);

        service
            .attach_asset_reference(AttachAssetReferenceInput {
                profile_id: profile.clone(),
                asset_id: committed.asset.id.clone(),
                owner_kind: "codex_entity".into(),
                owner_id: "ent-map".into(),
                role: Some("map".into()),
            })
            .await
            .unwrap();

        let d1 = service
            .detach_asset_reference(DetachAssetReferenceInput {
                profile_id: profile.clone(),
                asset_id: committed.asset.id.clone(),
                owner_kind: "book".into(),
                owner_id: book.id,
                role: Some("cover".into()),
                delete_unreferenced: Some(true),
            })
            .await
            .unwrap();
        assert_eq!(d1.remaining_references, 1);
        assert!(d1.original_preserved);
        assert!(!d1.asset_deleted);
        assert!(dir.path().join(&committed.asset.storage_key).exists());

        let d2 = service
            .detach_asset_reference(DetachAssetReferenceInput {
                profile_id: profile.clone(),
                asset_id: committed.asset.id.clone(),
                owner_kind: "codex_entity".into(),
                owner_id: "ent-map".into(),
                role: Some("map".into()),
                delete_unreferenced: Some(true),
            })
            .await
            .unwrap();
        assert_eq!(d2.remaining_references, 0);
        assert!(d2.asset_deleted);
        assert!(!dir.path().join(&committed.asset.storage_key).exists());
    });
}

#[test]
fn backup_includes_active_shared_asset_excludes_staging_and_regenerates_thumbnail() {
    run(async {
        let dir_a = tempdir().unwrap();
        let db_a = dir_a.path().join("my_book_writer.db");
        let pool_a = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(
                SqliteConnectOptions::new()
                    .filename(&db_a)
                    .create_if_missing(true)
                    .journal_mode(SqliteJournalMode::Wal)
                    .foreign_keys(true),
            )
            .await
            .unwrap();
        sqlx::migrate!("./migrations").run(&pool_a).await.unwrap();
        let (profile, _, _): (String, String, String) = sqlx::query_as(
            "SELECT p.id, f.id, t.id FROM local_profiles p, book_formats f, font_presets t LIMIT 1",
        )
        .fetch_one(&pool_a)
        .await
        .unwrap();

        let svc_a = ImageAssetService::new(&pool_a, dir_a.path());
        let raw_png = png_bytes(16, 12);
        let data = asset_media::encode_data_url(&raw_png, "image/png");
        let active = svc_a
            .import_shared_asset(
                StageAssetInput {
                    profile_id: profile.clone(),
                    asset_kind: "map".into(),
                    owner_kind: "profile".into(),
                    owner_id: profile.clone(),
                    original_filename: "mapa.png".into(),
                    data_base64: data.clone(),
                },
                Some("map".into()),
            )
            .await
            .unwrap();
        let staging = svc_a
            .stage_asset(StageAssetInput {
                profile_id: profile.clone(),
                asset_kind: "temp".into(),
                owner_kind: "draft_session".into(),
                owner_id: "nao-salvar".into(),
                original_filename: "temp.png".into(),
                data_base64: data,
            })
            .await
            .unwrap();

        let pkg_dir = tempdir().unwrap();
        let pkg_path = pkg_dir.path().join("c05.mbwbackup");
        let exported = BackupService::new(&pool_a, dir_a.path())
            .export_to(&pkg_path)
            .await
            .unwrap();
        assert_eq!(exported.assets_count, 1);
        assert_eq!(exported.missing_assets, 0);

        // Restaura em perfil descartável limpo (sem cache/thumbnails).
        let dir_b = tempdir().unwrap();
        let db_b = dir_b.path().join("my_book_writer.db");
        let pool_b = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(
                SqliteConnectOptions::new()
                    .filename(&db_b)
                    .create_if_missing(true)
                    .journal_mode(SqliteJournalMode::Wal)
                    .foreign_keys(true),
            )
            .await
            .unwrap();
        sqlx::migrate!("./migrations").run(&pool_b).await.unwrap();
        let imported = BackupService::new(&pool_b, dir_b.path())
            .import_from(&pkg_path)
            .await
            .unwrap();
        assert_eq!(imported.assets_restored, 1);

        let svc_b = ImageAssetService::new(&pool_b, dir_b.path());
        assert!(svc_b
            .get_shared_asset(&profile, &active.asset.id)
            .await
            .unwrap()
            .is_some());
        assert!(!dir_b.path().join(&staging.asset.storage_key).exists());

        let thumb_path =
            asset_media::thumbnail_path(dir_b.path(), &profile, &active.asset.id).unwrap();
        assert!(!thumb_path.exists());
        let thumb_url = svc_b
            .read_asset_media(ReadAssetMediaInput {
                profile_id: profile.clone(),
                asset_id: active.asset.id.clone(),
                variant: "thumbnail".into(),
            })
            .await
            .unwrap();
        assert!(thumb_url.starts_with("data:image/png;base64,"));
        assert!(thumb_path.exists());

        let orig_url = svc_b
            .read_asset_media(ReadAssetMediaInput {
                profile_id: profile,
                asset_id: active.asset.id,
                variant: "original".into(),
            })
            .await
            .unwrap();
        let orig_bytes = STANDARD
            .decode(orig_url.split_once(',').unwrap().1)
            .unwrap();
        assert_eq!(orig_bytes, raw_png);
    });
}
