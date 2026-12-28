use super::{validation::*, CodexService};
use crate::domain::codex::*;
use crate::error::AppError;
use crate::repositories::codex::CodexRepository as Repo;
use sqlx::SqliteConnection;
use uuid::Uuid;

struct SystemTypeSpec {
    slug: &'static str,
    name: &'static str,
    plural_name: &'static str,
    family: CodexKind,
    icon: &'static str,
    can_be_pov: bool,
    can_be_location: bool,
}

const SYSTEM_TYPES: &[SystemTypeSpec] = &[
    SystemTypeSpec {
        slug: "character",
        name: "Personagem",
        plural_name: "Personagens",
        family: CodexKind::Character,
        icon: "user-round",
        can_be_pov: true,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "location",
        name: "Lugar",
        plural_name: "Lugares",
        family: CodexKind::Location,
        icon: "map-pin",
        can_be_pov: false,
        can_be_location: true,
    },
    SystemTypeSpec {
        slug: "organization",
        name: "Organização",
        plural_name: "Organizações",
        family: CodexKind::Lore,
        icon: "building-2",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "species",
        name: "Povo ou espécie",
        plural_name: "Povos e espécies",
        family: CodexKind::Lore,
        icon: "users",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "culture",
        name: "Cultura",
        plural_name: "Culturas",
        family: CodexKind::Lore,
        icon: "landmark",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "religion",
        name: "Religião",
        plural_name: "Religiões",
        family: CodexKind::Lore,
        icon: "flame",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "language",
        name: "Idioma",
        plural_name: "Idiomas",
        family: CodexKind::Lore,
        icon: "languages",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "object",
        name: "Objeto",
        plural_name: "Objetos",
        family: CodexKind::Lore,
        icon: "gem",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "magic_system",
        name: "Sistema de magia",
        plural_name: "Sistemas de magia",
        family: CodexKind::Lore,
        icon: "wand-sparkles",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "technology",
        name: "Tecnologia",
        plural_name: "Tecnologias",
        family: CodexKind::Lore,
        icon: "cpu",
        can_be_pov: false,
        can_be_location: false,
    },
    SystemTypeSpec {
        slug: "lore",
        name: "Conceito",
        plural_name: "Conceitos",
        family: CodexKind::Lore,
        icon: "sparkles",
        can_be_pov: false,
        can_be_location: false,
    },
];

pub(super) async fn ensure_system_types(
    conn: &mut SqliteConnection,
    profile_id: &str,
) -> Result<(), AppError> {
    for (index, spec) in SYSTEM_TYPES.iter().enumerate() {
        if Repo::entity_type_by_slug(conn, profile_id, spec.slug)
            .await?
            .is_some()
        {
            continue;
        }
        let id = Uuid::now_v7().to_string();
        Repo::insert_entity_type(
            conn,
            &id,
            profile_id,
            spec.slug,
            spec.name,
            spec.plural_name,
            spec.family,
            spec.icon,
            spec.can_be_pov,
            spec.can_be_location,
            None,
            true,
            index as i64,
        )
        .await?;
    }
    Ok(())
}

fn validate_type_name(value: &str, field: &str) -> Result<String, AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 80 {
        return Err(invalid(&format!(
            "{field} deve ter entre 1 e 80 caracteres"
        )));
    }
    Ok(trimmed.to_string())
}

fn make_slug(name: &str) -> String {
    let mut slug = String::new();
    for ch in name.chars() {
        let lower = ch.to_ascii_lowercase();
        if lower.is_ascii_alphanumeric() {
            slug.push(lower);
        } else if (ch.is_whitespace() || ch == '-' || ch == '_') && !slug.ends_with('_') {
            slug.push('_');
        }
    }
    let trimmed = slug.trim_matches('_').to_string();
    if trimmed.is_empty() {
        format!("custom_{}", &Uuid::now_v7().simple().to_string()[..8])
    } else {
        trimmed
    }
}

pub(super) fn parse_family(value: &str) -> Result<CodexKind, AppError> {
    match value {
        "character" => Ok(CodexKind::Character),
        "location" => Ok(CodexKind::Location),
        "lore" => Ok(CodexKind::Lore),
        _ => Err(invalid("Família de tipo inválida")),
    }
}

impl CodexService<'_> {
    pub async fn list_entity_types(
        &self,
        profile_id: &str,
    ) -> Result<Vec<CodexEntityType>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        ensure_system_types(&mut tx, profile_id).await?;
        let items = Repo::entity_types(&mut tx, profile_id).await?;
        tx.commit().await?;
        Ok(items)
    }

    pub async fn create_entity_type(
        &self,
        input: CreateCodexEntityTypeInput,
    ) -> Result<CodexEntityType, AppError> {
        let name = validate_type_name(&input.name, "O nome do tipo")?;
        let plural_name = validate_type_name(&input.plural_name, "O nome plural")?;
        let icon = input
            .icon
            .as_deref()
            .map(str::trim)
            .filter(|v| !v.is_empty())
            .unwrap_or("sparkles")
            .to_string();
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        ensure_system_types(&mut tx, &input.profile_id).await?;
        if let Some(ref tpl_id) = input.default_template_id {
            Repo::template(&mut tx, &input.profile_id, tpl_id).await?;
        }
        let base_slug = make_slug(&name);
        let slug = if Repo::entity_type_by_slug(&mut tx, &input.profile_id, &base_slug)
            .await?
            .is_some()
        {
            format!("{base_slug}_{}", &Uuid::now_v7().simple().to_string()[..6])
        } else {
            base_slug
        };
        let position = Repo::next_entity_type_position(&mut tx, &input.profile_id).await?;
        let id = Uuid::now_v7().to_string();
        Repo::insert_entity_type(
            &mut tx,
            &id,
            &input.profile_id,
            &slug,
            &name,
            &plural_name,
            input.family,
            &icon,
            input.can_be_pov.unwrap_or(false),
            input.can_be_location.unwrap_or(false),
            input.default_template_id.as_deref(),
            false,
            position,
        )
        .await?;
        let created = Repo::entity_type(&mut tx, &input.profile_id, &id).await?;
        tx.commit().await?;
        Ok(created)
    }

    pub async fn update_entity_type(
        &self,
        profile_id: &str,
        id: &str,
        input: UpdateCodexEntityTypeInput,
    ) -> Result<CodexEntityType, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let mut item = Repo::entity_type(&mut tx, profile_id, id).await?;
        if item.is_system {
            return Err(invalid("Tipos iniciais do sistema não podem ser alterados"));
        }
        if let Some(name) = input.name {
            item.name = validate_type_name(&name, "O nome do tipo")?;
        }
        if let Some(plural_name) = input.plural_name {
            item.plural_name = validate_type_name(&plural_name, "O nome plural")?;
        }
        if let Some(icon) = input.icon {
            let trimmed = icon.trim();
            if !trimmed.is_empty() {
                item.icon = trimmed.to_string();
            }
        }
        if let Some(can_be_pov) = input.can_be_pov {
            item.can_be_pov = can_be_pov;
        }
        if let Some(can_be_location) = input.can_be_location {
            item.can_be_location = can_be_location;
        }
        if let Some(tpl_id) = input.default_template_id {
            if tpl_id.trim().is_empty() {
                item.default_template_id = None;
            } else {
                Repo::template(&mut tx, profile_id, &tpl_id).await?;
                item.default_template_id = Some(tpl_id);
            }
        }
        Repo::update_entity_type(&mut tx, &item).await?;
        let updated = Repo::entity_type(&mut tx, profile_id, id).await?;
        tx.commit().await?;
        Ok(updated)
    }

    pub async fn delete_entity_type(
        &self,
        input: DeleteCodexEntityTypeInput,
    ) -> Result<(), AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let item = Repo::entity_type(&mut tx, &input.profile_id, &input.id).await?;
        if item.is_system {
            return Err(invalid("Tipos iniciais do sistema não podem ser removidos"));
        }
        let in_use = Repo::count_entities_using_type(&mut tx, &input.profile_id, &input.id).await?;
        if in_use > 0 {
            let target_id = input.remap_to_type_id.as_deref().ok_or_else(|| {
                invalid("Este tipo possui fichas vinculadas. Escolha outro tipo para remapeá-las antes de excluir.")
            })?;
            if target_id == input.id {
                return Err(invalid("Escolha um tipo de destino diferente"));
            }
            let target = Repo::entity_type(&mut tx, &input.profile_id, target_id).await?;
            Repo::remap_entities_type(
                &mut tx,
                &input.profile_id,
                &input.id,
                &target.id,
                &target.family,
            )
            .await?;
        }
        Repo::delete_entity_type(&mut tx, &input.id).await?;
        tx.commit().await?;
        Ok(())
    }

    pub async fn toggle_entity_favorite(
        &self,
        scope: CodexScopeInput,
        id: &str,
        is_favorite: bool,
    ) -> Result<CodexEntity, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope).await?;
        writable(&scope)?;
        Repo::entity(&mut tx, &scope, id).await?;
        Repo::set_entity_favorite(&mut tx, id, is_favorite).await?;
        let updated = Repo::entity(&mut tx, &scope, id).await?;
        tx.commit().await?;
        Ok(updated)
    }
}
