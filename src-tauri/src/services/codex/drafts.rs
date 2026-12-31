use super::{presets, structure, types, validation::*, CodexService};
use crate::domain::codex::*;
use crate::error::AppError;
use crate::repositories::codex::CodexRepository as Repo;
use crate::repositories::image_asset_repository::ImageAssetRepository;
use crate::services::asset_media;
use crate::services::image_asset_service::ImageAssetService;
use serde_json::{json, Value};
use std::fs;
use std::path::{Path, PathBuf};
use uuid::Uuid;

impl CodexService<'_> {
    pub async fn list_drafts(
        &self,
        input: CodexScopeInput,
    ) -> Result<Vec<CodexSheetDraft>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input).await?;
        let drafts = Repo::list_drafts(&mut tx, &scope).await?;
        tx.commit().await?;
        Ok(drafts)
    }

    pub async fn get_draft(
        &self,
        input: CodexScopeInput,
        draft_id: &str,
    ) -> Result<Option<CodexSheetDraft>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input).await?;
        let draft = Repo::get_draft(&mut tx, &scope, draft_id).await?;
        tx.commit().await?;
        Ok(draft)
    }

    pub async fn save_draft(
        &self,
        input: SaveCodexDraftInput,
    ) -> Result<CodexSheetDraft, AppError> {
        let step_key = normalize_step_key(input.step_key.as_deref());
        let payload: CodexDraftPayload = serde_json::from_str(&input.payload_json)
            .map_err(|_| invalid("Dados do rascunho inválidos."))?;
        let normalized_payload = serde_json::to_string(&payload)
            .map_err(|_| invalid("Não foi possível serializar o rascunho."))?;
        if normalized_payload.len() > 2 * 1024 * 1024 {
            return Err(invalid("O rascunho ultrapassa o tamanho máximo permitido."));
        }

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input.scope).await?;
        writable(&scope)?;
        presets::ensure(&mut tx, &scope.profile_id).await?;
        types::ensure_system_types(&mut tx, &scope.profile_id).await?;

        let resolved_type = if let Some(ref tid) = input.entity_type_id {
            Repo::entity_type(&mut tx, &scope.profile_id, tid).await?
        } else {
            Repo::entity_type_by_slug(&mut tx, &scope.profile_id, input.kind.as_str())
                .await?
                .ok_or_else(|| invalid("Tipo inicial não encontrado."))?
        };
        let kind = types::parse_family(&resolved_type.family)?;

        let snapshot_json = if let Some(snap) = input.template_snapshot_json.as_deref() {
            if !snap.trim().is_empty() {
                let parsed: Value = serde_json::from_str(snap)
                    .map_err(|_| invalid("Estrutura do modelo no rascunho inválida."))?;
                serde_json::to_string(&parsed).map_err(|_| invalid("Modelo inválido."))?
            } else {
                "[]".into()
            }
        } else if let Some(ref tpl_id) = input.template_id {
            Repo::template(&mut tx, &scope.profile_id, tpl_id)
                .await?
                .schema_json
        } else {
            "[]".into()
        };

        let id = input
            .id
            .filter(|v| !v.trim().is_empty())
            .unwrap_or_else(|| Uuid::now_v7().to_string());
        asset_media::validate_safe_id(&id, "Identificador de rascunho")?;

        let draft = Repo::upsert_draft(
            &mut tx,
            &scope,
            &id,
            kind.as_str(),
            Some(&resolved_type.id),
            input.template_id.as_deref(),
            &snapshot_json,
            &normalized_payload,
            step_key,
        )
        .await?;
        tx.commit().await?;
        Ok(draft)
    }

    pub async fn discard_draft(
        &self,
        storage: &Path,
        input: CodexScopeInput,
        draft_id: &str,
    ) -> Result<bool, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input).await?;
        let removed = Repo::delete_draft(&mut tx, &scope, draft_id).await?;
        tx.commit().await?;

        let Some(draft) = removed else {
            return Ok(false);
        };
        if let Ok(payload) = serde_json::from_str::<CodexDraftPayload>(&draft.payload_json) {
            let asset_svc = ImageAssetService::new(self.pool, storage);
            for staged in payload.staged_assets {
                let _ = asset_svc
                    .cancel_staged_asset(&scope.profile_id, &staged.asset_id)
                    .await;
            }
        }
        Ok(true)
    }

    pub async fn complete_draft(
        &self,
        storage: &Path,
        input: CodexScopeInput,
        draft_id: &str,
    ) -> Result<CompleteCodexDraftResult, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input).await?;
        writable(&scope)?;
        let draft = Repo::get_draft(&mut tx, &scope, draft_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Rascunho não encontrado neste Códice.".into()))?;

        // Idempotência: chamadas repetidas retornam a mesma ficha concluída.
        if let Some(ref existing_id) = draft.completed_entity_id {
            let sheet = Repo::sheet(&mut tx, &scope, existing_id).await?;
            tx.commit().await?;
            return Ok(CompleteCodexDraftResult {
                sheet: Some(sheet),
                errors: Vec::new(),
            });
        }

        let payload: CodexDraftPayload = serde_json::from_str(&draft.payload_json)
            .map_err(|_| invalid("Dados do rascunho inválidos."))?;
        let errors = validate_draft_payload(&mut tx, &scope, &payload).await?;
        if !errors.is_empty() {
            return Ok(CompleteCodexDraftResult {
                sheet: None,
                errors,
            });
        }

        presets::ensure(&mut tx, &scope.profile_id).await?;
        types::ensure_system_types(&mut tx, &scope.profile_id).await?;
        let resolved_type = if let Some(ref tid) = draft.entity_type_id {
            Repo::entity_type(&mut tx, &scope.profile_id, tid).await?
        } else {
            Repo::entity_type_by_slug(&mut tx, &scope.profile_id, &draft.kind)
                .await?
                .ok_or_else(|| invalid("Tipo da ficha não encontrado."))?
        };
        let kind = types::parse_family(&resolved_type.family)?;
        let name = payload.name.trim().to_string();
        let entity_id = Uuid::now_v7().to_string();

        Repo::create(
            &mut tx,
            &scope,
            &entity_id,
            kind,
            Some(&resolved_type.id),
            &name,
        )
        .await?;
        let mut entity = Repo::entity(&mut tx, &scope, &entity_id).await?;
        entity.summary = text(payload.summary.clone())?;
        entity.role = text(payload.role.clone())?;
        entity.archetype = text(payload.archetype.clone())?;
        entity.status = text(payload.status.clone())?;
        let clean_tags = tags(payload.tags.clone())?;
        entity.tags_json =
            serde_json::to_string(&clean_tags).map_err(|_| invalid("Tags inválidas."))?;
        Repo::update(&mut tx, &entity).await?;

        let schema_inputs: Vec<CodexCategoryInput> = payload
            .categories
            .iter()
            .map(|cat| CodexCategoryInput {
                id: None,
                name: cat.name.clone(),
                fields: cat
                    .fields
                    .iter()
                    .map(|f| CodexFieldInput {
                        id: None,
                        label: f.label.clone(),
                        field_type: f.field_type,
                        value: normalized_field_value(f),
                        config: if f.config.is_object() {
                            f.config.clone()
                        } else {
                            json!({})
                        },
                    })
                    .collect(),
            })
            .collect();
        let prepared = structure::prepare(&mut tx, &scope, &entity_id, schema_inputs).await?;
        Repo::replace_structure(&mut tx, &entity_id, &prepared).await?;

        // Inicializa documentos narrativos com HTML salvo no rascunho.
        for cat in &payload.categories {
            for field in &cat.fields {
                if field.field_type != CodexFieldType::Document {
                    continue;
                }
                let html = field
                    .document_html
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .unwrap_or("");
                if html.is_empty() {
                    continue;
                }
                let field_id = match field_id_for_label(&mut tx, &entity_id, &field.label).await? {
                    Some(id) => id,
                    None => continue,
                };
                let doc_json = json!({ "type": "doc", "html": html }).to_string();
                Repo::create_document_in(&mut tx, &entity_id, &field_id, &field.label, &doc_json)
                    .await?;
            }
        }

        // Persiste vínculos explícitos opcionais com livros/séries do mesmo escopo.
        for link in &payload.work_links {
            match link.target_kind.as_str() {
                "book" => {
                    sqlx::query(
                        "INSERT OR IGNORE INTO codex_entity_work_links
                         (id, profile_id, entity_id, book_id, series_id, created_at)
                         VALUES (?, ?, ?, ?, NULL, datetime('now'))",
                    )
                    .bind(Uuid::now_v7().to_string())
                    .bind(&scope.profile_id)
                    .bind(&entity_id)
                    .bind(&link.target_id)
                    .execute(&mut *tx)
                    .await?;
                }
                "series" => {
                    sqlx::query(
                        "INSERT OR IGNORE INTO codex_entity_work_links
                         (id, profile_id, entity_id, book_id, series_id, created_at)
                         VALUES (?, ?, ?, NULL, ?, datetime('now'))",
                    )
                    .bind(Uuid::now_v7().to_string())
                    .bind(&scope.profile_id)
                    .bind(&entity_id)
                    .bind(&link.target_id)
                    .execute(&mut *tx)
                    .await?;
                }
                _ => {
                    return Err(invalid("Tipo de vínculo inválido."));
                }
            }
        }

        // Promove ativos C05 temporários (staging -> images/shared/) com compensação se commit falhar.
        let mut moved_files: Vec<(PathBuf, PathBuf)> = Vec::new();
        let has_primary = payload.staged_assets.iter().any(|a| a.is_primary);
        for (idx, staged) in payload.staged_assets.iter().enumerate() {
            let asset = match ImageAssetRepository::find_for_profile(
                &mut tx,
                &scope.profile_id,
                &staged.asset_id,
            )
            .await?
            {
                Some(a) => a,
                None => return Err(invalid("Uma imagem do rascunho não foi encontrada.")),
            };
            if asset.status != "staging" {
                return Err(invalid("Uma imagem do rascunho já foi processada."));
            }
            let ext = Path::new(&asset.storage_key)
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("png");
            let new_key = format!("images/shared/{}/{}.{}", scope.profile_id, asset.id, ext);
            let src = storage.join(asset_media::validate_staging_key(&asset.storage_key)?);
            let dst = storage.join(asset_media::validate_images_key(&new_key)?);
            if let Some(parent) = dst.parent() {
                fs::create_dir_all(parent)
                    .map_err(|_| invalid("Não foi possível preparar a pasta de imagens."))?;
            }
            fs::rename(&src, &dst).map_err(|_| {
                for (old_src, old_dst) in moved_files.iter().rev() {
                    let _ = fs::rename(old_dst, old_src);
                }
                invalid("Não foi possível confirmar uma imagem do rascunho. Nada foi salvo.")
            })?;
            moved_files.push((src, dst));

            ImageAssetRepository::promote_staging(
                &mut tx,
                &asset.id,
                &scope.profile_id,
                "gallery",
                "codex_entity",
                &entity_id,
                &new_key,
            )
            .await?;
            let image_row_id = Uuid::now_v7().to_string();
            let is_primary = if has_primary {
                staged.is_primary
            } else {
                idx == 0
            };
            sqlx::query(
                "INSERT INTO codex_entity_images
                 (id, entity_id, image_asset_id, caption, is_primary, position, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))",
            )
            .bind(&image_row_id)
            .bind(&entity_id)
            .bind(&asset.id)
            .bind(staged.caption.trim())
            .bind(is_primary)
            .bind(idx as i64)
            .execute(&mut *tx)
            .await?;
            ImageAssetRepository::attach_reference(
                &mut tx,
                &Uuid::now_v7().to_string(),
                &scope.profile_id,
                &asset.id,
                "codex_entity",
                &entity_id,
                "gallery",
            )
            .await?;
        }

        Repo::mark_draft_completed(&mut tx, &draft.id, &entity_id).await?;
        let sheet = Repo::sheet(&mut tx, &scope, &entity_id).await?;
        if let Err(err) = tx.commit().await {
            for (old_src, old_dst) in moved_files.iter().rev() {
                let _ = fs::rename(old_dst, old_src);
            }
            return Err(err.into());
        }

        Ok(CompleteCodexDraftResult {
            sheet: Some(sheet),
            errors: Vec::new(),
        })
    }
}

fn normalize_step_key(value: Option<&str>) -> &'static str {
    match value.unwrap_or("template") {
        "identity" => "identity",
        "categories" => "categories",
        "images" => "images",
        "links" => "links",
        "review" => "review",
        _ => "template",
    }
}

fn normalized_field_value(field: &CodexDraftField) -> Value {
    match field.field_type {
        CodexFieldType::Document => json!({ "type": "doc", "content": [] }),
        _ => field.value.clone(),
    }
}

async fn field_id_for_label(
    conn: &mut sqlx::SqliteConnection,
    entity_id: &str,
    label: &str,
) -> Result<Option<String>, AppError> {
    let row: Option<String> = sqlx::query_scalar(
        "SELECT f.id FROM codex_fields f
         JOIN codex_categories c ON c.id = f.category_id
         WHERE c.entity_id = ? AND f.label = ? AND f.field_type = 'document'
           AND f.deleted_at IS NULL AND c.deleted_at IS NULL
         ORDER BY c.position, f.position LIMIT 1",
    )
    .bind(entity_id)
    .bind(label)
    .fetch_optional(&mut *conn)
    .await?;
    Ok(row)
}

fn strip_html(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut in_tag = false;
    for ch in html.chars() {
        match ch {
            '<' => in_tag = true,
            '>' => {
                in_tag = false;
                out.push(' ');
            }
            _ if !in_tag => out.push(ch),
            _ => {}
        }
    }
    out.replace("&nbsp;", " ")
}

async fn validate_draft_payload(
    conn: &mut sqlx::SqliteConnection,
    scope: &CodexScope,
    payload: &CodexDraftPayload,
) -> Result<Vec<CodexDraftFieldError>, AppError> {
    let mut errors = Vec::new();
    let trimmed_name = payload.name.trim();
    if trimmed_name.is_empty() || trimmed_name.chars().count() > 160 {
        errors.push(CodexDraftFieldError {
            category_key: "identity".into(),
            field_key: "name".into(),
            field_label: "Nome da ficha".into(),
            step_key: "identity".into(),
            message: "Informe um nome com 1 a 160 caracteres.".into(),
        });
    }

    for cat in &payload.categories {
        for field in &cat.fields {
            let required = field
                .config
                .get("required")
                .and_then(Value::as_bool)
                .unwrap_or(field.field_type != CodexFieldType::Reference);
            match field.field_type {
                CodexFieldType::ShortText | CodexFieldType::LongText => {
                    let s = field.value.as_str().unwrap_or("").trim();
                    if required && s.is_empty() {
                        errors.push(CodexDraftFieldError {
                            category_key: cat.key.clone(),
                            field_key: field.key.clone(),
                            field_label: field.label.clone(),
                            step_key: "categories".into(),
                            message: format!("Preencha o campo “{}”.", field.label),
                        });
                    }
                }
                CodexFieldType::Tags => {
                    let valid_count = field
                        .value
                        .as_array()
                        .map(|arr| {
                            arr.iter()
                                .filter_map(Value::as_str)
                                .filter(|s| !s.trim().is_empty())
                                .count()
                        })
                        .unwrap_or(0);
                    if required && valid_count == 0 {
                        errors.push(CodexDraftFieldError {
                            category_key: cat.key.clone(),
                            field_key: field.key.clone(),
                            field_label: field.label.clone(),
                            step_key: "categories".into(),
                            message: format!("Adicione ao menos uma tag em “{}”.", field.label),
                        });
                    }
                }
                CodexFieldType::Scale => {
                    let ok = field
                        .value
                        .as_f64()
                        .is_some_and(|n| n.is_finite() && (0.0..=100.0).contains(&n));
                    if !ok {
                        errors.push(CodexDraftFieldError {
                            category_key: cat.key.clone(),
                            field_key: field.key.clone(),
                            field_label: field.label.clone(),
                            step_key: "categories".into(),
                            message: format!(
                                "Informe um valor entre 0 e 100 em “{}”.",
                                field.label
                            ),
                        });
                    }
                }
                CodexFieldType::Document => {
                    let raw = field
                        .document_html
                        .as_deref()
                        .or_else(|| field.value.as_str())
                        .unwrap_or("");
                    if required && strip_html(raw).trim().is_empty() {
                        errors.push(CodexDraftFieldError {
                            category_key: cat.key.clone(),
                            field_key: field.key.clone(),
                            field_label: field.label.clone(),
                            step_key: "categories".into(),
                            message: format!("Escreva o conteúdo de “{}”.", field.label),
                        });
                    }
                }
                CodexFieldType::Reference => {
                    let ids: Vec<&str> = field
                        .value
                        .as_array()
                        .map(|arr| {
                            arr.iter()
                                .filter_map(Value::as_str)
                                .filter(|s| !s.trim().is_empty())
                                .collect()
                        })
                        .unwrap_or_default();
                    if required && ids.is_empty() {
                        errors.push(CodexDraftFieldError {
                            category_key: cat.key.clone(),
                            field_key: field.key.clone(),
                            field_label: field.label.clone(),
                            step_key: "categories".into(),
                            message: format!("Selecione ao menos uma ficha em “{}”.", field.label),
                        });
                    }
                    for target_id in ids {
                        if Repo::entity(&mut *conn, scope, target_id).await.is_err() {
                            errors.push(CodexDraftFieldError {
                                category_key: cat.key.clone(),
                                field_key: field.key.clone(),
                                field_label: field.label.clone(),
                                step_key: "categories".into(),
                                message: format!(
                                    "Uma ficha vinculada em “{}” não está disponível neste Códice.",
                                    field.label
                                ),
                            });
                            break;
                        }
                    }
                }
            }
        }
    }

    Ok(errors)
}
