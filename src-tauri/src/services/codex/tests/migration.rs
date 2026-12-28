use super::*;
use serde_json::json;

#[test]
fn existing_database_upgrades_without_changing_books_or_chapters() {
    tauri::async_runtime::block_on(async {
        let directory = tempfile::tempdir().unwrap();
        for migration in std::fs::read_dir("migrations").unwrap() {
            let migration = migration.unwrap();
            if migration.file_name().to_string_lossy().as_ref() < "20261025010000_create_codex.sql"
            {
                std::fs::copy(
                    migration.path(),
                    directory.path().join(migration.file_name()),
                )
                .unwrap();
            }
        }
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::migrate::Migrator::new(directory.path())
            .await
            .unwrap()
            .run(&pool)
            .await
            .unwrap();
        let before = sqlx::query("SELECT * FROM local_profiles")
            .fetch_all(&pool)
            .await
            .unwrap()
            .len();
        let (profile, format, font): (String, String, String) = sqlx::query_as(
            "SELECT p.id,f.id,t.id FROM local_profiles p,book_formats f,font_presets t LIMIT 1",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let book = BookService::new(&pool).create_book(serde_json::from_value(json!({
            "profile_id":profile,"format_id":format,"font_preset_id":font,"title":"Antes do Códice","author_name":"Autora"
        })).unwrap()).await.unwrap();
        let original = serde_json::to_value(&book).unwrap();
        let chapters = crate::services::chapter_service::ChapterService::new(&pool);
        let chapter = chapters
            .create_chapter(
                serde_json::from_value(json!({ "book_id":book.id,
            "title":"Capítulo preservado","content_json":"{\"type\":\"doc\",\"blocks\":[]}" }))
                .unwrap(),
            )
            .await
            .unwrap();
        let original_chapter = serde_json::to_value(&chapter).unwrap();
        sqlx::migrate!("./migrations").run(&pool).await.unwrap();
        assert_eq!(
            sqlx::query("SELECT * FROM local_profiles")
                .fetch_all(&pool)
                .await
                .unwrap()
                .len(),
            before
        );
        let restored = BookService::new(&pool)
            .get_book_by_id(&book.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(serde_json::to_value(restored).unwrap(), original);
        assert_eq!(
            serde_json::to_value(
                chapters
                    .get_chapter_by_id(&chapter.id)
                    .await
                    .unwrap()
                    .unwrap()
            )
            .unwrap(),
            original_chapter
        );
        assert_eq!(
            CodexService::new(&pool)
                .list_templates(&profile, None)
                .await
                .unwrap()
                .len(),
            3
        );
    });
}

#[test]
fn promotion_failure_rolls_back_book_and_series_membership() {
    tauri::async_runtime::block_on(async {
        for through_series in [false, true] {
            let f = fixture().await;
            let sheet = f.create(CodexKind::Character, "Pessoa").await;
            let series = crate::services::series_service::SeriesService::new(&f.pool)
                .create_series(
                    serde_json::from_value(json!({"profile_id":f.profile,"name":"Saga"})).unwrap(),
                )
                .await
                .unwrap();
            if through_series {
                BookService::new(&f.pool)
                    .update_book(
                        &f.book,
                        serde_json::from_value(json!({"series_id":series.id})).unwrap(),
                    )
                    .await
                    .unwrap();
            }
            sqlx::raw_sql("CREATE TRIGGER fail_codex_promotion BEFORE UPDATE OF universe_id ON codex_entities BEGIN SELECT RAISE(ABORT,'injected failure'); END;")
                .execute(&f.pool).await.unwrap();
            if through_series {
                assert!(crate::services::series_service::SeriesService::new(&f.pool)
                    .update_series(
                        &series.id,
                        serde_json::from_value(json!({"universe_id":f.universe})).unwrap()
                    )
                    .await
                    .is_err());
                let world: Option<String> =
                    sqlx::query_scalar("SELECT universe_id FROM book_series WHERE id=?")
                        .bind(&series.id)
                        .fetch_one(&f.pool)
                        .await
                        .unwrap();
                assert!(world.is_none());
            } else {
                assert!(BookService::new(&f.pool)
                    .update_book(
                        &f.book,
                        serde_json::from_value(json!({"universe_id":f.universe})).unwrap()
                    )
                    .await
                    .is_err());
            }
            let world: Option<String> =
                sqlx::query_scalar("SELECT universe_id FROM books WHERE id=?")
                    .bind(&f.book)
                    .fetch_one(&f.pool)
                    .await
                    .unwrap();
            assert!(world.is_none());
            let restored = f
                .service()
                .get_sheet(f.scope(), &sheet.entity.id)
                .await
                .unwrap()
                .entity;
            assert_eq!(restored.origin_book_id, Some(f.book.clone()));
            assert_eq!(restored.book_id, (!through_series).then_some(f.book));
            assert_eq!(restored.series_id, through_series.then_some(series.id));
            assert!(restored.universe_id.is_none());
        }
    });
}

#[test]
fn legacy_series_keeps_homonyms_fields_links_and_volume_order() {
    tauri::async_runtime::block_on(async {
        let dir = tempfile::tempdir().unwrap();
        for file in std::fs::read_dir("migrations").unwrap() {
            let file = file.unwrap();
            if file.file_name().to_string_lossy().as_ref() < "20261226020000" {
                std::fs::copy(file.path(), dir.path().join(file.file_name())).unwrap();
            }
        }
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::migrate::Migrator::new(dir.path())
            .await
            .unwrap()
            .run(&pool)
            .await
            .unwrap();
        let (profile, format, font): (String, String, String) = sqlx::query_as(
            "SELECT p.id,f.id,t.id FROM local_profiles p, book_formats f,font_presets t LIMIT 1",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let series = crate::services::series_service::SeriesService::new(&pool)
            .create_series(
                serde_json::from_value(json!({"profile_id":profile,"name":"Saga"})).unwrap(),
            )
            .await
            .unwrap();
        let mut ids = Vec::new();
        for volume in 1..=2 {
            let book=BookService::new(&pool).create_book(serde_json::from_value(json!({
                "profile_id":profile,"series_id":series.id,"format_id":format,"font_preset_id":font,"title":format!("Livro {volume}"),"author_name":"Autora"
            })).unwrap()).await.unwrap();
            let chapter=crate::services::chapter_service::ChapterService::new(&pool).create_chapter(serde_json::from_value(json!({"book_id":book.id,"title":"Início","content_json":"{\"type\":\"doc\",\"blocks\":[]}"})).unwrap()).await.unwrap();
            let id = format!("person-{volume}");
            sqlx::query("INSERT INTO codex_entities(id,book_id,profile_id,kind,name,position,is_favorite,created_at,updated_at) VALUES(?,?,?,'character','Maria',0,1,'a','a')").bind(&id).bind(&book.id).bind(&profile).execute(&pool).await.unwrap();
            sqlx::query("INSERT INTO codex_categories(id,entity_id,name,position,created_at,updated_at) VALUES(?,?,'Perfil',0,'a','a')").bind(&id).bind(&id).execute(&pool).await.unwrap();
            sqlx::query("INSERT INTO chapter_codex_links VALUES(?,?,'appearance','a')")
                .bind(&chapter.id)
                .bind(&id)
                .execute(&pool)
                .await
                .unwrap();
            sqlx::query("INSERT INTO chapter_plot_metadata(chapter_id,pov_entity_id,updated_at) VALUES(?,?,'a')").bind(&chapter.id).bind(&id).execute(&pool).await.unwrap();
            sqlx::query("INSERT INTO timeline_events(id,profile_id,book_id,title,event_order,chapter_id,created_at,updated_at) VALUES(?,?,?,'Marco',0,?,'a','a')").bind(format!("event-{}",3-volume)).bind(&profile).bind(&book.id).bind(&chapter.id).execute(&pool).await.unwrap();
            ids.push(book.id);
        }
        sqlx::migrate!("./migrations").run(&pool).await.unwrap();
        let scope = CodexScopeInput {
            profile_id: profile,
            series_id: Some(series.id),
            universe_id: None,
            book_id: None,
        };
        let sheets = CodexService::new(&pool)
            .list_entities(scope.clone(), None)
            .await
            .unwrap();
        assert_eq!(sheets.len(), 2);
        assert!(sheets.iter().all(|s| s.is_favorite && s.name == "Maria"));
        let origins: Vec<String> = sqlx::query_scalar(
            "SELECT origin_book_id FROM timeline_events WHERE series_id=? ORDER BY event_order",
        )
        .bind(&scope.series_id)
        .fetch_all(&pool)
        .await
        .unwrap();
        assert_eq!(origins, ids);
        let count:i64=sqlx::query_scalar("SELECT count(*) FROM chapter_plot_metadata p JOIN chapter_codex_links l ON l.entity_id=p.pov_entity_id JOIN codex_categories c ON c.entity_id=l.entity_id").fetch_one(&pool).await.unwrap();
        assert_eq!(count, 2);
        assert!(sqlx::query("PRAGMA foreign_key_check")
            .fetch_all(&pool)
            .await
            .unwrap()
            .is_empty());
    });
}

#[test]
fn published_series_migration_keeps_its_checksum() {
    use sha2::{Digest, Sha384};

    let sql = include_str!("../../../../migrations/20261226020000_codex_series_scopes.sql");
    let checksum = Sha384::digest(sql.replace("\r\n", "\n").as_bytes());
    let checksum_hex: String = checksum.iter().map(|byte| format!("{byte:02x}")).collect();
    assert_eq!(
        checksum_hex,
        concat!(
            "f3c02b4f103aaa56c78caf30a8ef096fda3b8afad95e6c02cb9",
            "78816c5ba08a60b2c63136252a438c96c103cdce0588e"
        )
    );
}

#[test]
fn pre_context_database_upgrades_preserving_existing_codex_data() {
    tauri::async_runtime::block_on(async {
        let dir = tempfile::tempdir().unwrap();
        for file in std::fs::read_dir("migrations").unwrap() {
            let file = file.unwrap();
            if file.file_name().to_string_lossy().as_ref() < "20261227010000" {
                std::fs::copy(file.path(), dir.path().join(file.file_name())).unwrap();
            }
        }
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::migrate::Migrator::new(dir.path())
            .await
            .unwrap()
            .run(&pool)
            .await
            .unwrap();
        let (profile, format, font): (String, String, String) = sqlx::query_as(
            "SELECT p.id,f.id,t.id FROM local_profiles p, book_formats f, font_presets t LIMIT 1",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        let book = BookService::new(&pool)
            .create_book(
                serde_json::from_value(json!({
                    "profile_id": profile, "format_id": format, "font_preset_id": font,
                    "title": "Pré-13.1", "author_name": "Autor"
                }))
                .unwrap(),
            )
            .await
            .unwrap();
        let sheet = CodexService::new(&pool)
            .create_entity(CreateCodexEntityInput {
                scope: CodexScopeInput {
                    profile_id: profile.clone(),
                    book_id: Some(book.id.clone()),
                    series_id: None,
                    universe_id: None,
                },
                kind: CodexKind::Character,
                entity_type_id: None,
                name: "Arthur".into(),
                template_id: None,
            })
            .await
            .unwrap();
        sqlx::migrate!("./migrations").run(&pool).await.unwrap();
        let tree = CodexService::new(&pool)
            .resolve_context_tree(
                CodexScopeInput {
                    profile_id: profile,
                    book_id: Some(book.id),
                    series_id: None,
                    universe_id: None,
                },
                None,
            )
            .await
            .unwrap();
        assert_eq!(tree.root.entity_count, 1);
        assert_eq!(
            CodexService::new(&pool)
                .get_sheet(
                    CodexScopeInput {
                        profile_id: sheet.entity.profile_id.clone(),
                        book_id: sheet.entity.book_id.clone(),
                        series_id: None,
                        universe_id: None,
                    },
                    &sheet.entity.id
                )
                .await
                .unwrap()
                .entity
                .name,
            "Arthur"
        );
        assert!(sqlx::query("PRAGMA foreign_key_check")
            .fetch_all(&pool)
            .await
            .unwrap()
            .is_empty());
    });
}
