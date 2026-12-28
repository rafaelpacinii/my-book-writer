use super::{validation::*, CodexService};
use crate::domain::codex::*;
use crate::error::AppError;
use crate::repositories::codex::CodexRepository as Repo;
use crate::repositories::worldbuilding_repository::WorldbuildingRepository;
use crate::services::chapter_version_policy::word_count;
use std::collections::BTreeMap;

fn default_panel_preferences(profile_id: &str) -> CodexPanelPreferences {
    CodexPanelPreferences {
        profile_id: profile_id.to_string(),
        is_open_by_default: false,
        panel_width: 340,
        density: "compact".to_string(),
        shortcut: "Mod+Shift+K".to_string(),
        secondary_fields_by_type: BTreeMap::new(),
        updated_at: String::new(),
    }
}

fn validate_view_mode(value: Option<&str>) -> Result<&str, AppError> {
    match value.unwrap_or("continuous") {
        "continuous" => Ok("continuous"),
        "paged" => Ok("paged"),
        _ => Err(invalid("Modo de visualização inválido.")),
    }
}

fn validate_selection_direction(value: Option<&str>) -> Result<Option<&str>, AppError> {
    match value {
        None => Ok(None),
        Some("forward") => Ok(Some("forward")),
        Some("backward") => Ok(Some("backward")),
        Some("none") => Ok(Some("none")),
        Some(_) => Err(invalid("Direção de seleção inválida.")),
    }
}

fn validate_density(value: &str) -> Result<String, AppError> {
    match value {
        "compact" | "editorial" => Ok(value.to_string()),
        _ => Err(invalid("Densidade do painel inválida.")),
    }
}

fn validate_shortcut(value: &str) -> Result<String, AppError> {
    let trimmed = value.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 64 {
        return Err(invalid("Atalho inválido para o Códice."));
    }
    Ok(trimmed.to_string())
}

fn validate_secondary_fields(
    map: BTreeMap<String, Vec<String>>,
) -> Result<BTreeMap<String, Vec<String>>, AppError> {
    if map.len() > 64 {
        return Err(invalid("Número excessivo de tipos configurados."));
    }
    let mut cleaned = BTreeMap::new();
    for (type_key, fields) in map {
        let key = type_key.trim().to_string();
        if key.is_empty() || key.chars().count() > 80 {
            return Err(invalid("Identificador de tipo inválido nas preferências."));
        }
        if fields.len() > 6 {
            return Err(invalid("Escolha no máximo 6 campos secundários por tipo."));
        }
        let mut dedup = Vec::new();
        for f in fields {
            let trimmed = f.trim().to_string();
            if trimmed.is_empty() || trimmed.chars().count() > 160 {
                continue;
            }
            if !dedup.contains(&trimmed) {
                dedup.push(trimmed);
            }
        }
        cleaned.insert(key, dedup);
    }
    Ok(cleaned)
}

async fn build_resume_status(
    conn: &mut sqlx::SqliteConnection,
    profile_id: &str,
    book_id: &str,
) -> Result<Option<BookWritingResumeStatus>, AppError> {
    let Some((id, title, updated_at)) =
        Repo::book_summary_for_resume(conn, profile_id, book_id).await?
    else {
        return Ok(None);
    };
    let resume = Repo::get_writing_resume(conn, profile_id, &id).await?;
    let contents = WorldbuildingRepository::book_chapter_contents_in(conn, &id).await?;
    let book_word_count: i64 = contents.iter().map(|c| word_count(c) as i64).sum();
    let first_chapter = Repo::first_active_chapter(conn, &id).await?;

    let (chapter_id, chapter_title, chapter_status, fallback_chapter_id) =
        match resume.as_ref().and_then(|r| r.chapter_id.as_deref()) {
            Some(cid) => match Repo::active_chapter_title(conn, &id, cid).await? {
                Some(ctitle) => (Some(cid.to_string()), Some(ctitle), "valid", None),
                None => match first_chapter {
                    Some((fid, _)) => (None, None, "missing_chapter", Some(fid)),
                    None => (None, None, "no_chapters", None),
                },
            },
            None => match first_chapter {
                Some((fid, ftitle)) => (Some(fid), Some(ftitle), "valid", None),
                None => (None, None, "no_chapters", None),
            },
        };

    Ok(Some(BookWritingResumeStatus {
        resume,
        book_id: id,
        book_title: title,
        book_updated_at: updated_at,
        book_word_count,
        chapter_id,
        chapter_title,
        chapter_status: chapter_status.to_string(),
        fallback_chapter_id,
    }))
}

impl CodexService<'_> {
    pub async fn record_writing_resume(
        &self,
        input: RecordWritingResumeInput,
    ) -> Result<BookWritingResume, AppError> {
        let view_mode = validate_view_mode(input.view_mode.as_deref())?;
        let direction = validate_selection_direction(input.selection_direction.as_deref())?;
        let scroll_offset = input.scroll_offset.unwrap_or(0).max(0);
        if input.selection_start.is_some_and(|v| v < 0)
            || input.selection_end.is_some_and(|v| v < 0)
        {
            return Err(invalid("Posição de seleção inválida."));
        }
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        Repo::profile(&mut tx, &input.profile_id).await?;
        let scope = Repo::scope(
            &mut tx,
            &CodexScopeInput {
                profile_id: input.profile_id.clone(),
                book_id: Some(input.book_id.clone()),
                series_id: None,
                universe_id: None,
            },
        )
        .await?;
        if scope.is_archived {
            return Err(invalid(
                "Não é possível registrar retomada em livro arquivado.",
            ));
        }
        let valid_chapter_id = match input.chapter_id.as_deref() {
            Some(cid) if !cid.trim().is_empty() => {
                if Repo::active_chapter_for_book(&mut tx, &input.profile_id, &input.book_id, cid)
                    .await?
                    .is_some()
                {
                    Some(cid.to_string())
                } else {
                    None
                }
            }
            _ => None,
        };
        let saved = Repo::upsert_writing_resume(
            &mut tx,
            &input.profile_id,
            &input.book_id,
            valid_chapter_id.as_deref(),
            scroll_offset,
            input.selection_start,
            input.selection_end,
            direction,
            view_mode,
        )
        .await?;
        tx.commit().await?;
        Ok(saved)
    }

    pub async fn get_book_writing_resume(
        &self,
        profile_id: &str,
        book_id: &str,
    ) -> Result<Option<BookWritingResumeStatus>, AppError> {
        let mut conn = self.pool.acquire().await?;
        Repo::profile(&mut conn, profile_id).await?;
        build_resume_status(&mut conn, profile_id, book_id).await
    }

    pub async fn get_latest_writing_resume(
        &self,
        profile_id: &str,
    ) -> Result<Option<BookWritingResumeStatus>, AppError> {
        let mut conn = self.pool.acquire().await?;
        Repo::profile(&mut conn, profile_id).await?;
        let Some(book_id) = Repo::latest_resume_book_id(&mut conn, profile_id).await? else {
            return Ok(None);
        };
        build_resume_status(&mut conn, profile_id, &book_id).await
    }

    pub async fn get_panel_preferences(
        &self,
        profile_id: &str,
    ) -> Result<CodexPanelPreferences, AppError> {
        let mut conn = self.pool.acquire().await?;
        Repo::profile(&mut conn, profile_id).await?;
        let Some((is_open_by_default, panel_width, density, shortcut, json_str, updated_at)) =
            Repo::get_panel_preferences_row(&mut conn, profile_id).await?
        else {
            return Ok(default_panel_preferences(profile_id));
        };
        let secondary_fields_by_type = serde_json::from_str(&json_str).unwrap_or_default();
        Ok(CodexPanelPreferences {
            profile_id: profile_id.to_string(),
            is_open_by_default,
            panel_width,
            density,
            shortcut,
            secondary_fields_by_type,
            updated_at,
        })
    }

    pub async fn save_panel_preferences(
        &self,
        input: SaveCodexPanelPreferencesInput,
    ) -> Result<CodexPanelPreferences, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        Repo::profile(&mut tx, &input.profile_id).await?;
        let current = match Repo::get_panel_preferences_row(&mut tx, &input.profile_id).await? {
            Some((is_open_by_default, panel_width, density, shortcut, json_str, updated_at)) => {
                CodexPanelPreferences {
                    profile_id: input.profile_id.clone(),
                    is_open_by_default,
                    panel_width,
                    density,
                    shortcut,
                    secondary_fields_by_type: serde_json::from_str(&json_str).unwrap_or_default(),
                    updated_at,
                }
            }
            None => default_panel_preferences(&input.profile_id),
        };
        let is_open_by_default = input
            .is_open_by_default
            .unwrap_or(current.is_open_by_default);
        let panel_width = input.panel_width.unwrap_or(current.panel_width);
        if !(320..=384).contains(&panel_width) {
            return Err(invalid(
                "A largura do painel deve ficar entre 320 e 384 px.",
            ));
        }
        let density = match input.density {
            Some(ref d) => validate_density(d)?,
            None => current.density,
        };
        let shortcut = match input.shortcut {
            Some(ref s) => validate_shortcut(s)?,
            None => current.shortcut,
        };
        let secondary = match input.secondary_fields_by_type {
            Some(map) => validate_secondary_fields(map)?,
            None => current.secondary_fields_by_type,
        };
        let secondary_json =
            serde_json::to_string(&secondary).map_err(|_| invalid("Preferências inválidas."))?;
        Repo::upsert_panel_preferences(
            &mut tx,
            &input.profile_id,
            is_open_by_default,
            panel_width,
            &density,
            &shortcut,
            &secondary_json,
        )
        .await?;
        let updated_at = Repo::get_panel_preferences_row(&mut tx, &input.profile_id)
            .await?
            .map(|r| r.5)
            .unwrap_or_default();
        tx.commit().await?;
        Ok(CodexPanelPreferences {
            profile_id: input.profile_id,
            is_open_by_default,
            panel_width,
            density,
            shortcut,
            secondary_fields_by_type: secondary,
            updated_at,
        })
    }
}
