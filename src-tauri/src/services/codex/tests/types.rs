use super::*;
use serde_json::json;

#[test]
fn extensible_types_seed_remap_favorites_and_promotion() {
    tauri::async_runtime::block_on(async {
        let f = fixture().await;
        let service = f.service();

        let initial = service.list_entity_types(&f.profile).await.unwrap();
        assert_eq!(initial.len(), 11);
        assert!(initial.iter().all(|item| item.is_system));
        let again = service.list_entity_types(&f.profile).await.unwrap();
        assert_eq!(
            initial.iter().map(|i| &i.id).collect::<Vec<_>>(),
            again.iter().map(|i| &i.id).collect::<Vec<_>>()
        );

        let org = initial.iter().find(|i| i.slug == "organization").unwrap();
        assert!(service
            .delete_entity_type(DeleteCodexEntityTypeInput {
                profile_id: f.profile.clone(),
                id: org.id.clone(),
                remap_to_type_id: None,
            })
            .await
            .is_err());

        let custom = service
            .create_entity_type(CreateCodexEntityTypeInput {
                profile_id: f.profile.clone(),
                name: "Facção".into(),
                plural_name: "Facções".into(),
                family: CodexKind::Lore,
                icon: Some("shield".into()),
                can_be_pov: Some(false),
                can_be_location: Some(false),
                default_template_id: None,
            })
            .await
            .unwrap();
        assert!(!custom.is_system);

        let created = service
            .create_entity(CreateCodexEntityInput {
                scope: f.scope(),
                kind: CodexKind::Lore,
                entity_type_id: Some(custom.id.clone()),
                name: "Ordem do Farol".into(),
                template_id: None,
            })
            .await
            .unwrap();
        assert_eq!(
            created.entity.entity_type_id.as_deref(),
            Some(custom.id.as_str())
        );

        let fav = service
            .toggle_entity_favorite(f.scope(), &created.entity.id, true)
            .await
            .unwrap();
        assert!(fav.is_favorite);

        // Removing a type in use without remap must fail.
        assert!(service
            .delete_entity_type(DeleteCodexEntityTypeInput {
                profile_id: f.profile.clone(),
                id: custom.id.clone(),
                remap_to_type_id: None,
            })
            .await
            .is_err());

        // Promote book to universe: type and favorite must survive.
        let update_book_input =
            serde_json::from_value(json!({ "universe_id": f.universe })).unwrap();
        BookService::new(&f.pool)
            .update_book(&f.book, update_book_input)
            .await
            .unwrap();
        let promoted = service
            .get_sheet(f.world(), &created.entity.id)
            .await
            .unwrap();
        assert!(promoted.entity.is_favorite);
        assert_eq!(
            promoted.entity.entity_type_id.as_deref(),
            Some(custom.id.as_str())
        );

        // Remove custom type with remap to Organization.
        service
            .delete_entity_type(DeleteCodexEntityTypeInput {
                profile_id: f.profile.clone(),
                id: custom.id.clone(),
                remap_to_type_id: Some(org.id.clone()),
            })
            .await
            .unwrap();
        let remapped = service
            .get_sheet(f.world(), &created.entity.id)
            .await
            .unwrap();
        assert_eq!(
            remapped.entity.entity_type_id.as_deref(),
            Some(org.id.as_str())
        );
        assert_eq!(remapped.entity.kind, "lore");

        // Deleting universe archives scope: favorite toggle must be blocked.
        UniverseService::new(&f.pool)
            .delete_universe(&f.universe)
            .await
            .unwrap();
        assert!(service
            .toggle_entity_favorite(f.world(), &created.entity.id, false)
            .await
            .is_err());
    });
}
