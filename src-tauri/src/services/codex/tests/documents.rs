use super::{fixture, structure};
use crate::domain::codex::*;
use crate::error::AppError;
use crate::services::book_service::BookService;
use serde_json::json;

async fn create_doc_field(f: &super::Fixture) -> (String, String) {
    let sheet = f.create(CodexKind::Character, "Aragorn").await;
    let mut categories = structure(&sheet);
    categories[0].fields.push(CodexFieldInput {
        id: None,
        label: "Biografia".into(),
        field_type: CodexFieldType::Document,
        value: json!({ "type": "doc", "content": [] }),
        config: json!({}),
    });
    let updated = f
        .service()
        .save_structure(f.scope(), &sheet.entity.id, categories)
        .await
        .unwrap();
    let field = updated
        .fields
        .iter()
        .find(|item| item.field_type == "document")
        .unwrap();
    (sheet.entity.id, field.id.clone())
}

#[test]
fn document_lifecycle_revision_conflicts_and_versions() {
    tauri::async_runtime::block_on(async {
        let f = fixture().await;
        let (entity_id, field_id) = create_doc_field(&f).await;

        let doc = f
            .service()
            .get_or_create_document(f.scope(), &entity_id, &field_id)
            .await
            .unwrap();
        assert_eq!(doc.title, "Biografia");
        assert_eq!(doc.content_revision, 1);
        assert!(doc.track_changes_enabled);

        // Idempotent load
        let same = f
            .service()
            .get_or_create_document(f.scope(), &entity_id, &field_id)
            .await
            .unwrap();
        assert_eq!(same.id, doc.id);

        // Save increments revision and creates initial automatic snapshot
        let saved = f
            .service()
            .save_document(
                f.scope(),
                &doc.id,
                SaveCodexDocumentInput {
                    expected_revision: 1,
                    title: "Biografia completa".into(),
                    content_json: r#"{"text":"<p>Primeiro rascunho da história.</p>"}"#.into(),
                },
            )
            .await
            .unwrap();
        assert_eq!(saved.content_revision, 2);
        assert_eq!(saved.title, "Biografia completa");

        // Stale revision rejected
        let conflict = f
            .service()
            .save_document(
                f.scope(),
                &doc.id,
                SaveCodexDocumentInput {
                    expected_revision: 1,
                    title: "Stale".into(),
                    content_json: r#"{"text":"<p>Velho</p>"}"#.into(),
                },
            )
            .await;
        assert!(matches!(conflict, Err(AppError::Validation(_))));

        // Manual snapshot + second save + atomic restore with safety snapshot
        let v_manual = f
            .service()
            .create_document_version(f.scope(), &doc.id, Some("Marco 1"))
            .await
            .unwrap();
        assert_eq!(v_manual.description.as_deref(), Some("Marco 1"));

        let saved2 = f
            .service()
            .save_document(
                f.scope(),
                &doc.id,
                SaveCodexDocumentInput {
                    expected_revision: 2,
                    title: "Biografia completa".into(),
                    content_json: r#"{"text":"<p>Versão revisada depois.</p>"}"#.into(),
                },
            )
            .await
            .unwrap();
        assert_eq!(saved2.content_revision, 3);

        let restored = f
            .service()
            .restore_document_version(f.scope(), &doc.id, &v_manual.id, 3)
            .await
            .unwrap();
        assert_eq!(restored.content_revision, 4);
        assert_eq!(restored.content_json, v_manual.content_json);

        let versions = f
            .service()
            .list_document_versions(f.scope(), &doc.id)
            .await
            .unwrap();
        assert!(versions
            .iter()
            .any(|v| v.description.as_deref() == Some("Antes de restaurar versão #2")));

        // Delete a version
        assert!(f
            .service()
            .delete_document_version(f.scope(), &v_manual.id)
            .await
            .unwrap());
    });
}

#[test]
fn archived_codex_documents_are_read_only_and_non_document_fields_rejected() {
    tauri::async_runtime::block_on(async {
        let f = fixture().await;
        let sheet = f.create(CodexKind::Location, "Valfenda").await;
        let text_field = sheet
            .fields
            .iter()
            .find(|item| item.field_type != "document")
            .unwrap();

        let wrong = f
            .service()
            .get_or_create_document(f.scope(), &sheet.entity.id, &text_field.id)
            .await;
        assert!(matches!(wrong, Err(AppError::Validation(_))));

        let (entity_id, field_id) = create_doc_field(&f).await;
        let doc = f
            .service()
            .get_or_create_document(f.scope(), &entity_id, &field_id)
            .await
            .unwrap();

        BookService::new(&f.pool)
            .delete_book(&f.book)
            .await
            .unwrap();

        // Existing document remains readable
        let loaded = f
            .service()
            .get_or_create_document(f.scope(), &entity_id, &field_id)
            .await
            .unwrap();
        assert_eq!(loaded.id, doc.id);

        // Saving on archived scope is rejected
        let blocked = f
            .service()
            .save_document(
                f.scope(),
                &doc.id,
                SaveCodexDocumentInput {
                    expected_revision: 1,
                    title: "Bloqueado".into(),
                    content_json: r#"{"text":"<p>Tentativa</p>"}"#.into(),
                },
            )
            .await;
        assert!(matches!(blocked, Err(AppError::Validation(_))));
    });
}
