use super::*;
use crate::error::AppError;
use crate::services::chapter_service::ChapterService;
use crate::services::series_service::SeriesService;
use crate::services::worldbuilding_service::WorldbuildingService;
use serde_json::json;
use std::collections::BTreeMap;

async fn setup_aurora() -> (
    SqlitePool,
    String,
    String,
    String,
    String,
    String,
    String,
    String,
    String,
    String,
    String,
) {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .unwrap();
    sqlx::migrate!("./migrations").run(&pool).await.unwrap();
    let (profile, format, font): (String, String, String) = sqlx::query_as(
        "SELECT p.id,f.id,t.id FROM local_profiles p,book_formats f,font_presets t LIMIT 1",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    let aurora = UniverseService::new(&pool)
        .create_universe(
            serde_json::from_value(json!({"profile_id": profile, "name": "Aurora"})).unwrap(),
        )
        .await
        .unwrap();
    let saga_norte = SeriesService::new(&pool)
        .create_series(
            serde_json::from_value(
                json!({"profile_id": profile, "name": "Saga do Norte", "universe_id": aurora.id}),
            )
            .unwrap(),
        )
        .await
        .unwrap();
    let cronicas_sul = SeriesService::new(&pool)
        .create_series(
            serde_json::from_value(
                json!({"profile_id": profile, "name": "Crônicas do Sul", "universe_id": aurora.id}),
            )
            .unwrap(),
        )
        .await
        .unwrap();
    let vol1 = BookService::new(&pool)
        .create_book(serde_json::from_value(json!({
            "profile_id": profile, "format_id": format, "font_preset_id": font,
            "title": "Volume I", "author_name": "Autor", "series_id": saga_norte.id, "universe_id": aurora.id
        })).unwrap())
        .await
        .unwrap();
    let vol2 = BookService::new(&pool)
        .create_book(serde_json::from_value(json!({
            "profile_id": profile, "format_id": format, "font_preset_id": font,
            "title": "Volume II", "author_name": "Autor", "series_id": saga_norte.id, "universe_id": aurora.id
        })).unwrap())
        .await
        .unwrap();
    let sul1 = BookService::new(&pool)
        .create_book(serde_json::from_value(json!({
            "profile_id": profile, "format_id": format, "font_preset_id": font,
            "title": "Sul I", "author_name": "Autor", "series_id": cronicas_sul.id, "universe_id": aurora.id
        })).unwrap())
        .await
        .unwrap();
    let origem = BookService::new(&pool)
        .create_book(
            serde_json::from_value(json!({
                "profile_id": profile, "format_id": format, "font_preset_id": font,
                "title": "A Origem do Mundo", "author_name": "Autor", "universe_id": aurora.id
            }))
            .unwrap(),
        )
        .await
        .unwrap();
    let avulso = BookService::new(&pool)
        .create_book(
            serde_json::from_value(json!({
                "profile_id": profile, "format_id": format, "font_preset_id": font,
                "title": "Avulso", "author_name": "Autor"
            }))
            .unwrap(),
        )
        .await
        .unwrap();
    let ch12 = ChapterService::new(&pool)
        .create_chapter(
            serde_json::from_value(json!({
                "book_id": vol2.id,
                "title": "Capítulo 12",
                "content_json": "{\"type\":\"doc\",\"blocks\":[{\"type\":\"paragraph\",\"text\":\"Arthur e Helena entraram na fortaleza antiga.\"}]}"
            }))
            .unwrap(),
        )
        .await
        .unwrap();
    (
        pool,
        profile,
        aurora.id,
        saga_norte.id,
        cronicas_sul.id,
        vol1.id,
        vol2.id,
        sul1.id,
        origem.id,
        avulso.id,
        ch12.id,
    )
}

#[test]
fn context_tree_counts_distinct_and_ignores_origin_book_id_as_appearance() {
    tauri::async_runtime::block_on(async {
        let (
            pool,
            profile,
            aurora,
            saga_norte,
            cronicas_sul,
            vol1,
            vol2,
            sul1,
            origem,
            avulso,
            ch12,
        ) = setup_aurora().await;
        let svc = CodexService::new(&pool);
        let scope_vol2 = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: Some(vol2.clone()),
            series_id: None,
            universe_id: None,
        };
        let scope_sul1 = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: Some(sul1.clone()),
            series_id: None,
            universe_id: None,
        };
        let scope_origem = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: Some(origem.clone()),
            series_id: None,
            universe_id: None,
        };

        // Criado a partir de Vol I, sem vínculo explícito nem aparição:
        // origin_book_id deve ser preservado, mas NÃO conta automaticamente como aparição em Vol I.
        let origin_only = svc
            .create_entity(CreateCodexEntityInput {
                scope: CodexScopeInput {
                    profile_id: profile.clone(),
                    book_id: Some(vol1.clone()),
                    series_id: None,
                    universe_id: None,
                },
                kind: CodexKind::Lore,
                entity_type_id: None,
                name: "Espada Sem Vínculo".into(),
                template_id: None,
            })
            .await
            .unwrap();
        assert_eq!(
            origin_only.entity.origin_book_id.as_deref(),
            Some(vol1.as_str())
        );

        let arthur = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_vol2.clone(),
                name: "Arthur Valen".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: Some("Comandante da Guarda Real".into()),
                template_id: None,
                associate_book_id: Some(vol2.clone()),
                associate_series_id: Some(saga_norte.clone()),
                link_chapter_id: Some(ch12.clone()),
                client_request_id: None,
            })
            .await
            .unwrap();
        let _arthur_sul = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_sul1.clone(),
                name: "Arthur de Lorian".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: Some(sul1.clone()),
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: None,
            })
            .await
            .unwrap();
        let _fortaleza = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_origem.clone(),
                name: "Fortaleza de Árthur".into(),
                kind: CodexKind::Location,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: Some(origem.clone()),
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: None,
            })
            .await
            .unwrap();

        let tree = svc
            .resolve_context_tree(scope_vol2.clone(), Some(ch12.clone()))
            .await
            .unwrap();
        assert_eq!(tree.opened_project.id, vol2);
        assert_eq!(tree.owner.universe_id.as_deref(), Some(aurora.as_str()));
        assert_eq!(tree.default_coverage.kind, "book");
        assert_eq!(tree.default_coverage.id, vol2);
        assert_eq!(
            tree.active_chapter.as_ref().map(|c| c.id.as_str()),
            Some(ch12.as_str())
        );
        assert_eq!(tree.root.entity_count, 4);

        let norte_node = tree
            .root
            .children
            .iter()
            .find(|n| n.id == saga_norte)
            .unwrap();
        // Apenas Arthur Valen está associado à Saga/Vol II (não duplicado mesmo com book+series link!)
        assert_eq!(norte_node.entity_count, 1);
        let vol1_node = norte_node.children.iter().find(|n| n.id == vol1).unwrap();
        assert_eq!(
            vol1_node.entity_count, 0,
            "origin_book_id não deve contar como aparição"
        );
        let vol2_node = norte_node.children.iter().find(|n| n.id == vol2).unwrap();
        assert_eq!(vol2_node.entity_count, 1);
        let sul_node = tree
            .root
            .children
            .iter()
            .find(|n| n.id == cronicas_sul)
            .unwrap();
        assert_eq!(sul_node.entity_count, 1);

        // Projeto independente NÃO aparece na árvore de Aurora.
        assert!(!tree.root.children.iter().any(|n| n.id == avulso));

        // Rejeita abrangência de outro proprietário.
        let err = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope_vol2.clone(),
                coverage_kind: Some("book".into()),
                coverage_id: Some(avulso.clone()),
                chapter_id: None,
                query: None,
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: None,
                offset: None,
            })
            .await
            .unwrap_err();
        assert!(matches!(err, AppError::Validation(_)));

        // Busca unificada sem acento prioriza capítulo -> abrangência -> restante.
        let res = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope_vol2.clone(),
                coverage_kind: Some("book".into()),
                coverage_id: Some(vol2.clone()),
                chapter_id: Some(ch12.clone()),
                query: Some("arthur".into()),
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: None,
                offset: None,
            })
            .await
            .unwrap();
        assert_eq!(res.total_count, 3);
        assert_eq!(res.items[0].entity.id, arthur.entity.id);
        assert_eq!(res.items[0].match_tier, "chapter");
        assert!(res.items[1].match_tier == "rest_of_owner");
        assert!(res.items[2].match_tier == "rest_of_owner");

        // Remoção de vínculo explícito NÃO remove vínculo narrativo do capítulo nem origin_book_id.
        let updated_links = svc
            .set_entity_work_links(
                scope_vol2.clone(),
                &arthur.entity.id,
                SetCodexWorkLinksInput {
                    book_ids: vec![],
                    series_ids: vec![],
                },
            )
            .await
            .unwrap();
        assert!(updated_links.explicit_book_ids.is_empty());
        assert!(updated_links.explicit_series_ids.is_empty());
        assert_eq!(updated_links.narrative_book_ids, vec![vol2.clone()]);
        assert_eq!(updated_links.origin_book_id.as_deref(), Some(vol2.as_str()));
        let appearances = WorldbuildingService::new(&pool)
            .list_entity_appearances(scope_vol2, &arthur.entity.id)
            .await
            .unwrap();
        assert_eq!(appearances.len(), 1);
    });
}

#[test]
fn quick_create_rolls_back_on_invalid_link_and_searches_text_fields_only() {
    tauri::async_runtime::block_on(async {
        let (
            pool,
            profile,
            _aurora,
            _saga_norte,
            _cronicas_sul,
            _vol1,
            vol2,
            _sul1,
            _origem,
            avulso,
            _ch12,
        ) = setup_aurora().await;
        let svc = CodexService::new(&pool);
        let scope_vol2 = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: Some(vol2.clone()),
            series_id: None,
            universe_id: None,
        };

        // Falha por capítulo inexistente não deixa ficha parcial.
        let err = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_vol2.clone(),
                name: "Fantasma".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: Some(vol2.clone()),
                associate_series_id: None,
                link_chapter_id: Some("capitulo-inexistente".into()),
                client_request_id: None,
            })
            .await
            .unwrap_err();
        assert!(matches!(err, AppError::Validation(_)));
        assert!(svc
            .list_entities(scope_vol2.clone(), None)
            .await
            .unwrap()
            .is_empty());

        // Falha por associação a livro de outro acervo não deixa ficha parcial.
        let err2 = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_vol2.clone(),
                name: "Fantasma 2".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: Some(avulso),
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: None,
            })
            .await
            .unwrap_err();
        assert!(matches!(err2, AppError::Validation(_)));
        assert!(svc
            .list_entities(scope_vol2.clone(), None)
            .await
            .unwrap()
            .is_empty());

        // Busca em short_text/long_text/tags funciona sem casar conteúdo de document.
        let sheet = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope_vol2.clone(),
                name: "Helena".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: None,
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: None,
            })
            .await
            .unwrap();
        let cats = vec![CodexCategoryInput {
            id: None,
            name: "Notas".into(),
            fields: vec![
                CodexFieldInput {
                    id: None,
                    label: "Olhos".into(),
                    field_type: CodexFieldType::ShortText,
                    value: json!("Esmeralda vibrante"),
                    config: json!({}),
                },
                CodexFieldInput {
                    id: None,
                    label: "Dossiê".into(),
                    field_type: CodexFieldType::Document,
                    value: json!({"type": "doc", "content": [{"type": "paragraph", "text": "segredodocumento"}]}),
                    config: json!({}),
                },
            ],
        }];
        svc.save_structure(scope_vol2.clone(), &sheet.entity.id, cats)
            .await
            .unwrap();

        let hit = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope_vol2.clone(),
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: Some("esmeralda".into()),
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: None,
                offset: None,
            })
            .await
            .unwrap();
        assert_eq!(hit.total_count, 1);

        let miss = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope_vol2,
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: Some("segredodocumento".into()),
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: None,
                offset: None,
            })
            .await
            .unwrap();
        assert_eq!(miss.total_count, 0);
    });
}

#[test]
fn views_resume_and_panel_preferences_persist_without_mutating_editorial_timestamps() {
    tauri::async_runtime::block_on(async {
        let f = fixture().await;
        let svc = f.service();
        let sheet = f.create(CodexKind::Character, "Irene").await;
        let original_updated_at = sheet.entity.updated_at.clone();

        let view = svc
            .record_entity_view(f.scope(), &sheet.entity.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(view.view_count, 1);
        let reloaded = svc.get_sheet(f.scope(), &sheet.entity.id).await.unwrap();
        assert_eq!(reloaded.entity.updated_at, original_updated_at);

        let recent = svc.list_recent_views(f.scope(), Some(5)).await.unwrap();
        assert_eq!(recent.len(), 1);
        assert_eq!(recent[0].entity_id, sheet.entity.id);

        // Livro sem capítulos.
        let status_empty = svc
            .get_book_writing_resume(&f.profile, &f.book)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(status_empty.chapter_status, "no_chapters");

        // Capítulo válido.
        let ch = ChapterService::new(&f.pool)
            .create_chapter(
                serde_json::from_value(json!({
                    "book_id": f.book,
                    "title": "Capítulo 1",
                    "content_json": "{\"type\":\"doc\",\"blocks\":[{\"type\":\"paragraph\",\"text\":\"Uma duas três palavras.\"}]}"
                }))
                .unwrap(),
            )
            .await
            .unwrap();
        let ch_next = ChapterService::new(&f.pool)
            .create_chapter(
                serde_json::from_value(json!({
                    "book_id": f.book,
                    "title": "Capítulo 2",
                    "content_json": "{\"type\":\"doc\",\"blocks\":[{\"type\":\"paragraph\",\"text\":\"Continuação.\"}]}"
                }))
                .unwrap(),
            )
            .await
            .unwrap();
        let saved_resume = svc
            .record_writing_resume(RecordWritingResumeInput {
                profile_id: f.profile.clone(),
                book_id: f.book.clone(),
                chapter_id: Some(ch.id.clone()),
                scroll_offset: Some(420),
                selection_start: Some(12),
                selection_end: Some(4),
                selection_direction: Some("backward".into()),
                view_mode: Some("paged".into()),
            })
            .await
            .unwrap();
        assert_eq!(saved_resume.scroll_offset, 420);
        assert_eq!(
            saved_resume.selection_direction.as_deref(),
            Some("backward")
        );

        let latest = svc
            .get_latest_writing_resume(&f.profile)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(latest.book_id, f.book);
        assert_eq!(latest.chapter_status, "valid");
        assert_eq!(latest.chapter_id.as_deref(), Some(ch.id.as_str()));
        assert!(latest.book_word_count >= 5);

        // Capítulo excluído com outro disponível vira missing_chapter com fallback.
        ChapterService::new(&f.pool)
            .delete_chapter(&ch.id)
            .await
            .unwrap();
        let after_delete = svc
            .get_book_writing_resume(&f.profile, &f.book)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(after_delete.chapter_status, "missing_chapter");
        assert_eq!(
            after_delete.fallback_chapter_id.as_deref(),
            Some(ch_next.id.as_str())
        );

        // Quando todos os capítulos são excluídos, volta para no_chapters.
        ChapterService::new(&f.pool)
            .delete_chapter(&ch_next.id)
            .await
            .unwrap();
        let after_all_deleted = svc
            .get_book_writing_resume(&f.profile, &f.book)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(after_all_deleted.chapter_status, "no_chapters");

        // Arquivo histórico: record_entity_view é no-op seguro.
        BookService::new(&f.pool)
            .delete_book(&f.book)
            .await
            .unwrap();
        assert!(svc
            .record_entity_view(f.scope(), &sheet.entity.id)
            .await
            .unwrap()
            .is_none());

        // Preferências do painel com validação de limites.
        let defaults = svc.get_panel_preferences(&f.profile).await.unwrap();
        assert_eq!(defaults.panel_width, 340);
        assert_eq!(defaults.density, "compact");

        let bad_width = svc
            .save_panel_preferences(SaveCodexPanelPreferencesInput {
                profile_id: f.profile.clone(),
                panel_width: Some(500),
                ..Default::default()
            })
            .await
            .unwrap_err();
        assert!(matches!(bad_width, AppError::Validation(_)));

        let mut secondary = BTreeMap::new();
        secondary.insert("character".into(), vec!["Idade".into(), "Olhos".into()]);
        let saved_prefs = svc
            .save_panel_preferences(SaveCodexPanelPreferencesInput {
                profile_id: f.profile.clone(),
                is_open_by_default: Some(true),
                panel_width: Some(360),
                density: Some("editorial".into()),
                shortcut: Some("Ctrl+Alt+C".into()),
                secondary_fields_by_type: Some(secondary),
            })
            .await
            .unwrap();
        assert!(saved_prefs.is_open_by_default);
        assert_eq!(saved_prefs.panel_width, 360);
        assert_eq!(saved_prefs.density, "editorial");
        assert_eq!(saved_prefs.shortcut, "Ctrl+Alt+C");
        assert_eq!(saved_prefs.secondary_fields_by_type["character"].len(), 2);
    });
}

#[test]
fn contextual_search_filters_512_entities_before_pagination_and_keeps_idempotency() {
    tauri::async_runtime::block_on(async {
        let (pool, profile, aurora, _s1, _s2, _v1, _v2, _sul1, _origem, _avulso, _ch12) =
            setup_aurora().await;
        let svc = CodexService::new(&pool);
        let scope = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: None,
            series_id: None,
            universe_id: Some(aurora.clone()),
        };

        // Insert 509 filler entities + 3 Zuleica variants directly into SQLite (total 512).
        for idx in 0..509 {
            let id = format!("ent-{idx:03}");
            let name = format!("Figurante {idx:03}");
            sqlx::query(
                "INSERT INTO codex_entities (id, profile_id, book_id, series_id, universe_id, kind, name, position, is_favorite, tags_json, created_at, updated_at)
                 VALUES (?1, ?2, NULL, NULL, ?3, 'character', ?4, ?5, 0, '[]', '2026-12-28T10:00:00Z', '2026-12-28T10:00:00Z')",
            )
            .bind(&id)
            .bind(&profile)
            .bind(&aurora)
            .bind(&name)
            .bind(idx as i64)
            .execute(&pool)
            .await
            .unwrap();
        }
        for (pos, (id, name, fav)) in [
            ("ent-zuleica-1", "Zuleica", 0i64),
            ("ent-zuleica-2", "Zuléica", 1i64),
            ("ent-zuleica-3", "Zuleica", 0i64),
        ]
        .into_iter()
        .enumerate()
        {
            sqlx::query(
                "INSERT INTO codex_entities (id, profile_id, book_id, series_id, universe_id, kind, name, position, is_favorite, tags_json, created_at, updated_at)
                 VALUES (?1, ?2, NULL, NULL, ?3, 'character', ?4, ?5, ?6, '[]', '2026-12-28T10:00:00Z', '2026-12-28T10:00:00Z')",
            )
            .bind(id)
            .bind(&profile)
            .bind(&aurora)
            .bind(name)
            .bind(509 + pos as i64)
            .bind(fav)
            .execute(&pool)
            .await
            .unwrap();
        }

        // Unfiltered window of 500 does not include Zuleica.
        let win = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope.clone(),
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: None,
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: Some(500),
                offset: Some(0),
            })
            .await
            .unwrap();
        assert_eq!(win.total_count, 512);
        assert_eq!(win.items.len(), 500);
        assert!(!win.items.iter().any(|i| i.entity.id == "ent-zuleica-1"));

        // Search finds all 3 Zuleica variants across the full corpus.
        let hit = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope.clone(),
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: Some("zuleica".into()),
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: Some(50),
                offset: Some(0),
            })
            .await
            .unwrap();
        assert_eq!(hit.total_count, 3);

        // entity_ids resolves reference beyond first 500.
        let resolved = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: scope.clone(),
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: None,
                entity_type_id: None,
                kind: None,
                entity_ids: Some(vec!["ent-zuleica-2".into()]),
                favorites_only: None,
                status: None,
                limit: Some(10),
                offset: Some(0),
            })
            .await
            .unwrap();
        assert_eq!(resolved.total_count, 1);
        assert_eq!(resolved.items[0].entity.id, "ent-zuleica-2");

        // Contiguous pagination yields all 512 unique IDs.
        let mut seen = std::collections::HashSet::new();
        for offset in (0..512).step_by(50) {
            let page = svc
                .list_contextual_entities(ContextualCodexQueryInput {
                    scope: scope.clone(),
                    coverage_kind: None,
                    coverage_id: None,
                    chapter_id: None,
                    query: None,
                    entity_type_id: None,
                    kind: None,
                    entity_ids: None,
                    favorites_only: None,
                    status: None,
                    limit: Some(50),
                    offset: Some(offset),
                })
                .await
                .unwrap();
            for item in page.items {
                assert!(seen.insert(item.entity.id));
            }
        }
        assert_eq!(seen.len(), 512);

        // Profile isolation.
        let foreign = svc
            .list_contextual_entities(ContextualCodexQueryInput {
                scope: CodexScopeInput {
                    profile_id: "other-profile".into(),
                    book_id: None,
                    series_id: None,
                    universe_id: Some(aurora.clone()),
                },
                coverage_kind: None,
                coverage_id: None,
                chapter_id: None,
                query: Some("zuleica".into()),
                entity_type_id: None,
                kind: None,
                entity_ids: None,
                favorites_only: None,
                status: None,
                limit: Some(10),
                offset: Some(0),
            })
            .await;
        assert!(foreign.is_err());

        // Quick-create idempotency via client_request_id.
        let c1 = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope.clone(),
                name: "Lorian".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: None,
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: Some("rust-idem-1".into()),
            })
            .await
            .unwrap();
        let c1_retry = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope: scope.clone(),
                name: "Lorian".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: None,
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: Some("rust-idem-1".into()),
            })
            .await
            .unwrap();
        assert_eq!(c1.entity.id, c1_retry.entity.id);
        let c2 = svc
            .quick_create_entity(QuickCreateCodexEntityInput {
                scope,
                name: "Lorian".into(),
                kind: CodexKind::Character,
                entity_type_id: None,
                summary: None,
                template_id: None,
                associate_book_id: None,
                associate_series_id: None,
                link_chapter_id: None,
                client_request_id: Some("rust-idem-2".into()),
            })
            .await
            .unwrap();
        assert_ne!(c1.entity.id, c2.entity.id);
    });
}
