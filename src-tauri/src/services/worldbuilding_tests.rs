use crate::domain::codex::{CodexKind, CodexScopeInput, CreateCodexEntityInput};
use crate::domain::worldbuilding::{
    CreateTimelineEventInput, UpdateChapterPlotInput, UpdateTimelineEventInput,
    UpdateWritingGoalsInput,
};
use crate::services::book_service::BookService;
use crate::services::chapter_service::ChapterService;
use crate::services::chapter_version_service::ChapterVersionService;
use crate::services::codex::CodexService;
use crate::services::worldbuilding_service::WorldbuildingService;
use sqlx::{sqlite::SqlitePoolOptions, SqlitePool};

async fn setup() -> (SqlitePool, String, String, String) {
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
    let book_input = serde_json::from_value(serde_json::json!({
        "profile_id": profile,
        "format_id": format,
        "font_preset_id": font,
        "title": "A Sociedade",
        "author_name": "Autor"
    }))
    .unwrap();
    let book = BookService::new(&pool)
        .create_book(book_input)
        .await
        .unwrap();
    let chapter = ChapterService::new(&pool)
        .create_chapter(
            serde_json::from_value(serde_json::json!({
                "book_id": book.id,
                "title": "Capítulo 1"
            }))
            .unwrap(),
        )
        .await
        .unwrap();
    (pool, profile, book.id, chapter.id)
}

#[test]
fn chapter_plot_links_appearances_writing_goals_and_timeline_work_end_to_end() {
    tauri::async_runtime::block_on(async {
        let (pool, profile, book_id, chapter_id) = setup().await;
        let scope = CodexScopeInput {
            profile_id: profile.clone(),
            book_id: Some(book_id.clone()),
            series_id: None,
            universe_id: None,
        };
        let codex = CodexService::new(&pool);
        let hero = codex
            .create_entity(CreateCodexEntityInput {
                scope: scope.clone(),
                kind: CodexKind::Character,
                entity_type_id: None,
                name: "Frodo".into(),
                template_id: None,
            })
            .await
            .unwrap();
        let city = codex
            .create_entity(CreateCodexEntityInput {
                scope: scope.clone(),
                kind: CodexKind::Location,
                entity_type_id: None,
                name: "Condado".into(),
                template_id: None,
            })
            .await
            .unwrap();

        let wb = WorldbuildingService::new(&pool);
        let meta = wb
            .update_chapter_plot_metadata(
                &chapter_id,
                UpdateChapterPlotInput {
                    plot_status: "revised".into(),
                    plot_act: "Ato 1".into(),
                    synopsis: "A partida inesperada.".into(),
                    pov_entity_id: Some(hero.entity.id.clone()),
                    location_entity_id: Some(city.entity.id.clone()),
                    linked_entity_ids: vec![hero.entity.id.clone()],
                },
            )
            .await
            .unwrap();
        assert_eq!(meta.plot_status, "revised");
        assert_eq!(meta.pov_entity_id.as_deref(), Some(hero.entity.id.as_str()));

        let appearances = wb
            .list_entity_appearances(scope.clone(), &hero.entity.id)
            .await
            .unwrap();
        assert!(appearances.iter().any(|a| a.link_role == "pov"));
        assert!(appearances.iter().any(|a| a.link_role == "appearance"));

        // Writing goals + automatic word logging on save
        let summary = wb
            .update_writing_goals(UpdateWritingGoalsInput {
                profile_id: profile.clone(),
                daily_word_goal: Some(500),
                book_id: Some(book_id.clone()),
                book_word_goal: Some(50_000),
            })
            .await
            .unwrap();
        assert_eq!(summary.daily_word_goal, 500);
        assert_eq!(summary.book_word_goal, 50_000);

        ChapterVersionService::new(&pool)
            .save_with_history(
                &chapter_id,
                0,
                r#"{"text":"<p>Um dois três quatro cinco palavras novas.</p>"}"#,
            )
            .await
            .unwrap();

        let after_save = wb
            .get_writing_goals_summary(&profile, Some(&book_id))
            .await
            .unwrap();
        assert_eq!(after_save.today_words, 7);
        assert_eq!(after_save.book_total_words, 7);

        // Timeline CRUD + reorder
        let e1 = wb
            .create_timeline_event(
                scope.clone(),
                CreateTimelineEventInput {
                    title: "A Festa".into(),
                    era_label: "TE 3001".into(),
                    description: "Aniversário de Bilbo.".into(),
                    chapter_id: Some(chapter_id.clone()),
                    entity_ids: vec![hero.entity.id.clone()],
                },
            )
            .await
            .unwrap();
        let e2 = wb
            .create_timeline_event(
                scope.clone(),
                CreateTimelineEventInput {
                    title: "A Partida".into(),
                    era_label: "TE 3018".into(),
                    description: "Saída do Condado.".into(),
                    chapter_id: None,
                    entity_ids: vec![city.entity.id.clone()],
                },
            )
            .await
            .unwrap();
        let updated = wb
            .update_timeline_event(
                scope.clone(),
                &e1.id,
                UpdateTimelineEventInput {
                    title: "A Festa de Bilbo".into(),
                    era_label: "TE 3001".into(),
                    description: "Despedida no Condado.".into(),
                    chapter_id: Some(chapter_id.clone()),
                    entity_ids: vec![hero.entity.id.clone()],
                },
            )
            .await
            .unwrap();
        assert_eq!(updated.title, "A Festa de Bilbo");

        let reordered = wb
            .reorder_timeline_events(scope.clone(), vec![e2.id.clone(), e1.id.clone()])
            .await
            .unwrap();
        assert_eq!(reordered[0].id, e2.id);
        assert_eq!(reordered[1].id, e1.id);

        assert!(wb
            .delete_timeline_event(scope.clone(), &e2.id)
            .await
            .unwrap());
        let remaining = wb.list_timeline_events(scope).await.unwrap();
        assert_eq!(remaining.len(), 1);
    });
}
