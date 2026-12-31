use super::fixture;
use crate::domain::codex::*;
use crate::domain::image_asset::StageAssetInput;
use crate::services::asset_media;
use crate::services::image_asset_service::ImageAssetService;
use image::{DynamicImage, ImageFormat};
use serde_json::json;
use std::io::Cursor;
use tempfile::tempdir;

fn png_url() -> String {
    let mut out = Cursor::new(Vec::new());
    DynamicImage::new_rgb8(4, 4)
        .write_to(&mut out, ImageFormat::Png)
        .unwrap();
    asset_media::encode_data_url(&out.into_inner(), "image/png")
}

fn full_payload(name: &str, staged_asset_id: Option<String>, book_id: &str) -> CodexDraftPayload {
    CodexDraftPayload {
        name: name.into(),
        role: "Protagonista".into(),
        archetype: "Guardiã".into(),
        status: "Ativa".into(),
        summary: "Resumo completo.".into(),
        tags: vec!["norte".into()],
        categories: vec![CodexDraftCategory {
            key: "cat-1".into(),
            name: "Dados".into(),
            fields: vec![
                CodexDraftField {
                    key: "f-short".into(),
                    label: "Alcunha".into(),
                    field_type: CodexFieldType::ShortText,
                    value: json!("Ayla"),
                    config: json!({}),
                    document_html: None,
                },
                CodexDraftField {
                    key: "f-long".into(),
                    label: "Biografia".into(),
                    field_type: CodexFieldType::LongText,
                    value: json!("Nasceu no farol boreal."),
                    config: json!({}),
                    document_html: None,
                },
                CodexDraftField {
                    key: "f-tags".into(),
                    label: "Traços".into(),
                    field_type: CodexFieldType::Tags,
                    value: json!(["corajosa"]),
                    config: json!({}),
                    document_html: None,
                },
                CodexDraftField {
                    key: "f-scale".into(),
                    label: "Liderança".into(),
                    field_type: CodexFieldType::Scale,
                    value: json!(0), // Zero é válido!
                    config: json!({}),
                    document_html: None,
                },
                CodexDraftField {
                    key: "f-doc".into(),
                    label: "Crônica".into(),
                    field_type: CodexFieldType::Document,
                    value: json!({ "type": "doc", "content": [] }),
                    config: json!({}),
                    document_html: Some("<p>Registro inicial.</p>".into()),
                },
                CodexDraftField {
                    key: "f-ref".into(),
                    label: "Vínculos".into(),
                    field_type: CodexFieldType::Reference,
                    value: json!([]),
                    config: json!({}),
                    document_html: None,
                },
            ],
        }],
        staged_assets: staged_asset_id
            .map(|id| {
                vec![CodexDraftStagedAsset {
                    asset_id: id,
                    original_filename: "ayla.png".into(),
                    caption: "Retrato".into(),
                    is_primary: true,
                }]
            })
            .unwrap_or_default(),
        work_links: vec![CodexDraftWorkLink {
            target_kind: "book".into(),
            target_id: book_id.into(),
        }],
    }
}

#[test]
fn draft_stays_private_validates_required_fields_and_cleans_staged_assets_on_discard() {
    tauri::async_runtime::block_on(async {
        let fx = fixture().await;
        let dir = tempdir().unwrap();
        let svc = fx.service();
        let asset_svc = ImageAssetService::new(&fx.pool, dir.path());

        let staged = asset_svc
            .stage_asset(StageAssetInput {
                profile_id: fx.profile.clone(),
                asset_kind: "sheet_draft".into(),
                owner_kind: "draft_session".into(),
                owner_id: "draft-privado".into(),
                original_filename: "ayla.png".into(),
                data_base64: png_url(),
            })
            .await
            .unwrap();

        let mut incomplete = full_payload("   ", Some(staged.asset.id.clone()), &fx.book);
        incomplete.categories[0].fields[0].value = json!("   "); // whitespace-only inválido
        incomplete.categories[0].fields[2].value = json!([]); // tags vazia inválida
        incomplete.categories[0].fields[4].document_html = Some("<p>   </p>".into()); // doc vazio

        let saved = svc
            .save_draft(SaveCodexDraftInput {
                id: Some("draft-privado".into()),
                scope: fx.scope(),
                kind: CodexKind::Character,
                entity_type_id: None,
                template_id: None,
                template_snapshot_json: None,
                payload_json: serde_json::to_string(&incomplete).unwrap(),
                step_key: Some("categories".into()),
            })
            .await
            .unwrap();

        // Rascunho privado nunca aparece como entidade publicada.
        assert!(svc
            .list_entities(fx.scope(), None)
            .await
            .unwrap()
            .is_empty());
        assert_eq!(svc.list_drafts(fx.scope()).await.unwrap().len(), 1);

        let res = svc
            .complete_draft(dir.path(), fx.scope(), &saved.id)
            .await
            .unwrap();
        assert!(res.sheet.is_none());
        assert!(res.errors.len() >= 4);
        assert!(res.errors.iter().any(|e| e.field_key == "name"));
        assert!(res.errors.iter().any(|e| e.field_key == "f-short"));
        assert!(res.errors.iter().any(|e| e.field_key == "f-tags"));
        assert!(res.errors.iter().any(|e| e.field_key == "f-doc"));
        // Escala 0 NÃO gera erro!
        assert!(!res.errors.iter().any(|e| e.field_key == "f-scale"));

        // Descartar remove rascunho e ativo temporário.
        assert!(svc
            .discard_draft(dir.path(), fx.scope(), &saved.id)
            .await
            .unwrap());
        assert!(svc.list_drafts(fx.scope()).await.unwrap().is_empty());
        assert!(!dir.path().join(&staged.asset.storage_key).exists());
    });
}

#[test]
fn complete_draft_is_atomic_promotes_c05_asset_and_is_idempotent() {
    tauri::async_runtime::block_on(async {
        let fx = fixture().await;
        let dir = tempdir().unwrap();
        let svc = fx.service();
        let asset_svc = ImageAssetService::new(&fx.pool, dir.path());

        let staged = asset_svc
            .stage_asset(StageAssetInput {
                profile_id: fx.profile.clone(),
                asset_kind: "sheet_draft".into(),
                owner_kind: "draft_session".into(),
                owner_id: "draft-ok".into(),
                original_filename: "ayla.png".into(),
                data_base64: png_url(),
            })
            .await
            .unwrap();

        let payload = full_payload("Ayla Complete", Some(staged.asset.id.clone()), &fx.book);
        let saved = svc
            .save_draft(SaveCodexDraftInput {
                id: Some("draft-ok".into()),
                scope: fx.scope(),
                kind: CodexKind::Character,
                entity_type_id: None,
                template_id: None,
                template_snapshot_json: None,
                payload_json: serde_json::to_string(&payload).unwrap(),
                step_key: Some("review".into()),
            })
            .await
            .unwrap();

        let first = svc
            .complete_draft(dir.path(), fx.scope(), &saved.id)
            .await
            .unwrap();
        assert!(first.errors.is_empty());
        let sheet = first.sheet.expect("sheet should be created");
        assert_eq!(sheet.entity.name, "Ayla Complete");
        assert_eq!(sheet.entity.role.as_deref(), Some("Protagonista"));
        assert_eq!(sheet.images.len(), 1);
        assert!(sheet.images[0].is_primary);
        assert!(!dir.path().join(&staged.asset.storage_key).exists());

        // Ativo promovido para images/shared/ com referência ativa.
        let promoted = asset_svc
            .get_shared_asset(&fx.profile, &staged.asset.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(promoted.asset.status, "active");
        assert!(promoted.asset.storage_key.starts_with("images/shared/"));
        assert_eq!(promoted.reference_count, 1);

        // Idempotência: repetir conclusão devolve a mesma ficha sem duplicar.
        let second = svc
            .complete_draft(dir.path(), fx.scope(), &saved.id)
            .await
            .unwrap();
        assert!(second.errors.is_empty());
        assert_eq!(second.sheet.unwrap().entity.id, sheet.entity.id);
        assert_eq!(svc.list_entities(fx.scope(), None).await.unwrap().len(), 1);
        assert!(svc.list_drafts(fx.scope()).await.unwrap().is_empty());
    });
}
