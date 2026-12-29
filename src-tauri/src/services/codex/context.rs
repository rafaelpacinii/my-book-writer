use super::{presets, structure, types, validation::*, CodexService};
use crate::domain::codex::*;
use crate::error::AppError;
use crate::repositories::codex::CodexRepository as Repo;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::sync::{Mutex, OnceLock};
use uuid::Uuid;

const MAX_QUICK_CREATE_IDEMPOTENCY_ENTRIES: usize = 512;

fn quick_create_cache() -> &'static Mutex<HashMap<(String, String), String>> {
    static CACHE: OnceLock<Mutex<HashMap<(String, String), String>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn lookup_idempotent_entity(profile_id: &str, request_id: &str) -> Option<String> {
    let cache = quick_create_cache().lock().ok()?;
    cache
        .get(&(profile_id.to_string(), request_id.to_string()))
        .cloned()
}

fn store_idempotent_entity(profile_id: &str, request_id: &str, entity_id: &str) {
    if let Ok(mut cache) = quick_create_cache().lock() {
        if cache.len() >= MAX_QUICK_CREATE_IDEMPOTENCY_ENTRIES {
            if let Some(evict) = cache.keys().next().cloned() {
                cache.remove(&evict);
            }
        }
        cache.insert(
            (profile_id.to_string(), request_id.to_string()),
            entity_id.to_string(),
        );
    }
}

fn fold_char(ch: char) -> char {
    match ch.to_ascii_lowercase() {
        'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' | 'À' | 'Á' | 'Â' | 'Ã' | 'Ä' | 'Å' => 'a',
        'ç' | 'Ç' => 'c',
        'è' | 'é' | 'ê' | 'ë' | 'È' | 'É' | 'Ê' | 'Ë' => 'e',
        'ì' | 'í' | 'î' | 'ï' | 'Ì' | 'Í' | 'Î' | 'Ï' => 'i',
        'ñ' | 'Ñ' => 'n',
        'ò' | 'ó' | 'ô' | 'õ' | 'ö' | 'Ò' | 'Ó' | 'Ô' | 'Õ' | 'Ö' => 'o',
        'ù' | 'ú' | 'û' | 'ü' | 'Ù' | 'Ú' | 'Û' | 'Ü' => 'u',
        'ý' | 'ÿ' | 'Ý' => 'y',
        other => other,
    }
}

pub(super) fn normalize_search(text: &str) -> String {
    text.chars()
        .filter(|ch| !('\u{0300}'..='\u{036F}').contains(ch))
        .flat_map(|ch| {
            let folded = fold_char(ch);
            folded.to_lowercase()
        })
        .collect()
}

fn extract_field_text(field_type: &str, value_json: &str) -> String {
    let parsed: Value = match serde_json::from_str(value_json) {
        Ok(value) => value,
        Err(_) => return String::new(),
    };
    match field_type {
        "short_text" | "long_text" => parsed.as_str().unwrap_or("").trim().to_string(),
        "tags" => parsed
            .as_array()
            .map(|items| {
                items
                    .iter()
                    .filter_map(Value::as_str)
                    .collect::<Vec<_>>()
                    .join(" ")
            })
            .unwrap_or_default(),
        _ => String::new(),
    }
}

fn same_owner_label(owner: &CodexScope, owner_label: &str) -> CodexCoverageRef {
    let (kind, id) = if let Some(ref uid) = owner.universe_id {
        ("universe", uid.clone())
    } else if let Some(ref sid) = owner.series_id {
        ("series", sid.clone())
    } else {
        ("book", owner.book_id.clone().unwrap_or_default())
    };
    CodexCoverageRef {
        kind: kind.to_string(),
        id,
        label: owner_label.to_string(),
    }
}

fn build_context_memberships(
    entities: &[CodexEntity],
    explicit_links: &[crate::repositories::codex::context::EntityWorkLinkRow],
    narrative_links: &[(String, String)],
) -> (
    HashMap<String, HashSet<String>>,
    HashMap<String, HashSet<String>>,
    HashMap<String, HashSet<String>>,
) {
    let mut explicit_books: HashMap<String, HashSet<String>> = HashMap::new();
    let mut explicit_series: HashMap<String, HashSet<String>> = HashMap::new();
    let mut narrative_books: HashMap<String, HashSet<String>> = HashMap::new();
    let valid_ids: HashSet<&str> = entities.iter().map(|e| e.id.as_str()).collect();
    for link in explicit_links {
        if !valid_ids.contains(link.entity_id.as_str()) {
            continue;
        }
        if let Some(ref book_id) = link.book_id {
            explicit_books
                .entry(link.entity_id.clone())
                .or_default()
                .insert(book_id.clone());
        }
        if let Some(ref series_id) = link.series_id {
            explicit_series
                .entry(link.entity_id.clone())
                .or_default()
                .insert(series_id.clone());
        }
    }
    for (entity_id, book_id) in narrative_links {
        if !valid_ids.contains(entity_id.as_str()) {
            continue;
        }
        narrative_books
            .entry(entity_id.clone())
            .or_default()
            .insert(book_id.clone());
    }
    (explicit_books, explicit_series, narrative_books)
}

fn entity_in_book(
    entity_id: &str,
    book_id: &str,
    explicit_books: &HashMap<String, HashSet<String>>,
    narrative_books: &HashMap<String, HashSet<String>>,
) -> bool {
    explicit_books
        .get(entity_id)
        .is_some_and(|set| set.contains(book_id))
        || narrative_books
            .get(entity_id)
            .is_some_and(|set| set.contains(book_id))
}

fn entity_in_series(
    entity_id: &str,
    series_id: &str,
    series_book_ids: &HashSet<&str>,
    explicit_books: &HashMap<String, HashSet<String>>,
    explicit_series: &HashMap<String, HashSet<String>>,
    narrative_books: &HashMap<String, HashSet<String>>,
) -> bool {
    if explicit_series
        .get(entity_id)
        .is_some_and(|set| set.contains(series_id))
    {
        return true;
    }
    series_book_ids
        .iter()
        .any(|book_id| entity_in_book(entity_id, book_id, explicit_books, narrative_books))
}

fn resolve_default_coverage(
    opened: &CodexProjectRef,
    owner: &CodexScope,
    owner_label: &str,
    active_chapter: Option<&CodexActiveChapter>,
) -> CodexCoverageRef {
    if opened.kind == "book" && active_chapter.is_some() {
        return CodexCoverageRef {
            kind: "book".to_string(),
            id: opened.id.clone(),
            label: opened.name.clone(),
        };
    }
    if opened.kind == "book" {
        return CodexCoverageRef {
            kind: "book".to_string(),
            id: opened.id.clone(),
            label: opened.name.clone(),
        };
    }
    if opened.kind == "series" {
        if owner.universe_id.is_some() {
            return CodexCoverageRef {
                kind: "series".to_string(),
                id: opened.id.clone(),
                label: opened.name.clone(),
            };
        }
        return same_owner_label(owner, owner_label);
    }
    same_owner_label(owner, owner_label)
}

fn is_valid_coverage(
    coverage_kind: &str,
    coverage_id: &str,
    owner: &CodexScope,
    series: &[crate::repositories::codex::context::OwnerSeriesRow],
    books: &[crate::repositories::codex::context::OwnerBookRow],
) -> bool {
    match coverage_kind {
        "universe" => owner.universe_id.as_deref() == Some(coverage_id),
        "series" => {
            owner.series_id.as_deref() == Some(coverage_id)
                || series.iter().any(|s| s.id == coverage_id)
        }
        "book" => {
            owner.book_id.as_deref() == Some(coverage_id)
                || books.iter().any(|b| b.id == coverage_id)
        }
        _ => false,
    }
}

fn sorted_vec(set: Option<&HashSet<String>>) -> Vec<String> {
    let mut values: Vec<String> = set.map(|s| s.iter().cloned().collect()).unwrap_or_default();
    values.sort();
    values
}

fn context_labels_for(
    entity_id: &str,
    owner: &CodexScope,
    owner_label: &str,
    series_map: &HashMap<&str, &str>,
    books: &[crate::repositories::codex::context::OwnerBookRow],
    explicit_books: &HashMap<String, HashSet<String>>,
    explicit_series: &HashMap<String, HashSet<String>>,
    narrative_books: &HashMap<String, HashSet<String>>,
) -> Vec<String> {
    let mut labels = Vec::new();
    for b in books {
        if entity_in_book(entity_id, &b.id, explicit_books, narrative_books) {
            let label = match b
                .series_id
                .as_deref()
                .and_then(|sid| series_map.get(sid).copied())
            {
                Some(series_name) => format!("{series_name} · {}", b.title),
                None => b.title.clone(),
            };
            if !labels.contains(&label) {
                labels.push(label);
            }
        }
    }
    if let Some(sids) = explicit_series.get(entity_id) {
        let mut sorted_sids: Vec<&str> = sids.iter().map(String::as_str).collect();
        sorted_sids.sort();
        for sid in sorted_sids {
            if let Some(name) = series_map.get(sid) {
                let label = (*name).to_string();
                if !labels.contains(&label) {
                    labels.push(label);
                }
            }
        }
    }
    if labels.is_empty() && owner.universe_id.is_some() {
        labels.push(owner_label.to_string());
    }
    labels
}

impl CodexService<'_> {
    pub async fn resolve_context_tree(
        &self,
        input: CodexScopeInput,
        chapter_id: Option<String>,
    ) -> Result<CodexContextTree, AppError> {
        let mut conn = self.pool.acquire().await?;
        let opened = Repo::project_ref(&mut conn, &input).await?;
        let owner = Repo::scope(&mut conn, &input).await?;
        let owner_label = Repo::owner_label(&mut conn, &owner).await?;
        let active_chapter = match (opened.kind.as_str(), chapter_id.as_deref()) {
            ("book", Some(cid)) if !cid.trim().is_empty() => {
                Repo::active_chapter_for_book(&mut conn, &owner.profile_id, &opened.id, cid).await?
            }
            _ => None,
        };
        let entities = Repo::entities(&mut conn, &owner, None).await?;
        let series = Repo::owner_series(&mut conn, &owner).await?;
        let books = Repo::owner_books(&mut conn, &owner).await?;
        let explicit_links = Repo::owner_explicit_work_links(&mut conn, &owner).await?;
        let narrative_links = Repo::owner_narrative_book_links(&mut conn, &owner).await?;
        let (explicit_books, explicit_series, narrative_books) =
            build_context_memberships(&entities, &explicit_links, &narrative_links);

        let total_entities = entities.len() as i64;
        let count_book = |book_id: &str| -> i64 {
            entities
                .iter()
                .filter(|e| entity_in_book(&e.id, book_id, &explicit_books, &narrative_books))
                .count() as i64
        };
        let count_series = |series_id: &str| -> i64 {
            let sbooks: HashSet<&str> = books
                .iter()
                .filter(|b| b.series_id.as_deref() == Some(series_id))
                .map(|b| b.id.as_str())
                .collect();
            entities
                .iter()
                .filter(|e| {
                    entity_in_series(
                        &e.id,
                        series_id,
                        &sbooks,
                        &explicit_books,
                        &explicit_series,
                        &narrative_books,
                    )
                })
                .count() as i64
        };

        let root = if let Some(ref uid) = owner.universe_id {
            let mut children: Vec<CodexContextTreeNode> = series
                .iter()
                .map(|s| {
                    let s_books = books
                        .iter()
                        .filter(|b| b.series_id.as_deref() == Some(s.id.as_str()))
                        .map(|b| CodexContextTreeNode {
                            kind: "book".to_string(),
                            id: b.id.clone(),
                            name: b.title.clone(),
                            entity_count: count_book(&b.id),
                            series_volume: b.series_volume,
                            is_archived: b.is_archived,
                            children: Vec::new(),
                        })
                        .collect();
                    CodexContextTreeNode {
                        kind: "series".to_string(),
                        id: s.id.clone(),
                        name: s.name.clone(),
                        entity_count: count_series(&s.id),
                        series_volume: None,
                        is_archived: s.is_archived,
                        children: s_books,
                    }
                })
                .collect();
            for b in books.iter().filter(|b| b.series_id.is_none()) {
                children.push(CodexContextTreeNode {
                    kind: "book".to_string(),
                    id: b.id.clone(),
                    name: b.title.clone(),
                    entity_count: count_book(&b.id),
                    series_volume: b.series_volume,
                    is_archived: b.is_archived,
                    children: Vec::new(),
                });
            }
            CodexContextTreeNode {
                kind: "universe".to_string(),
                id: uid.clone(),
                name: owner_label.clone(),
                entity_count: total_entities,
                series_volume: None,
                is_archived: owner.is_archived,
                children,
            }
        } else if let Some(ref sid) = owner.series_id {
            let s_books = books
                .iter()
                .map(|b| CodexContextTreeNode {
                    kind: "book".to_string(),
                    id: b.id.clone(),
                    name: b.title.clone(),
                    entity_count: count_book(&b.id),
                    series_volume: b.series_volume,
                    is_archived: b.is_archived,
                    children: Vec::new(),
                })
                .collect();
            CodexContextTreeNode {
                kind: "series".to_string(),
                id: sid.clone(),
                name: owner_label.clone(),
                entity_count: total_entities,
                series_volume: None,
                is_archived: owner.is_archived,
                children: s_books,
            }
        } else {
            CodexContextTreeNode {
                kind: "book".to_string(),
                id: owner.book_id.clone().unwrap_or_default(),
                name: owner_label.clone(),
                entity_count: total_entities,
                series_volume: None,
                is_archived: owner.is_archived,
                children: Vec::new(),
            }
        };

        let default_coverage =
            resolve_default_coverage(&opened, &owner, &owner_label, active_chapter.as_ref());
        Ok(CodexContextTree {
            opened_project: opened,
            owner,
            owner_label,
            default_coverage,
            active_chapter,
            root,
        })
    }

    pub async fn list_contextual_entities(
        &self,
        input: ContextualCodexQueryInput,
    ) -> Result<ContextualCodexResult, AppError> {
        let mut conn = self.pool.acquire().await?;
        let opened = Repo::project_ref(&mut conn, &input.scope).await?;
        let owner = Repo::scope(&mut conn, &input.scope).await?;
        let owner_label = Repo::owner_label(&mut conn, &owner).await?;
        let series = Repo::owner_series(&mut conn, &owner).await?;
        let books = Repo::owner_books(&mut conn, &owner).await?;

        let active_chapter = match (opened.kind.as_str(), input.chapter_id.as_deref()) {
            ("book", Some(cid)) if !cid.trim().is_empty() => {
                Repo::active_chapter_for_book(&mut conn, &owner.profile_id, &opened.id, cid).await?
            }
            _ => None,
        };
        let default_cov =
            resolve_default_coverage(&opened, &owner, &owner_label, active_chapter.as_ref());
        let (coverage_kind, coverage_id) =
            match (input.coverage_kind.as_deref(), input.coverage_id.as_deref()) {
                (Some(kind), Some(id)) if !kind.trim().is_empty() && !id.trim().is_empty() => {
                    if !is_valid_coverage(kind, id, &owner, &series, &books) {
                        return Err(invalid(
                            "A abrangência selecionada não pertence ao acervo compartilhado atual.",
                        ));
                    }
                    (kind.to_string(), id.to_string())
                }
                (None, None) => (default_cov.kind, default_cov.id),
                _ => {
                    return Err(invalid(
                        "Informe tipo e identificador da abrangência juntos.",
                    ))
                }
            };

        let entities = Repo::entities(&mut conn, &owner, input.kind).await?;
        let entity_types = Repo::entity_types(&mut conn, &owner.profile_id).await?;
        let explicit_links = Repo::owner_explicit_work_links(&mut conn, &owner).await?;
        let narrative_links = Repo::owner_narrative_book_links(&mut conn, &owner).await?;
        let field_rows = Repo::owner_searchable_fields(&mut conn, &owner).await?;
        let views = Repo::owner_entity_views(&mut conn, &owner).await?;
        let chapter_ids: HashSet<String> = match active_chapter {
            Some(ref ch) => Repo::chapter_linked_entity_ids(&mut conn, &owner.profile_id, &ch.id)
                .await?
                .into_iter()
                .collect(),
            None => HashSet::new(),
        };

        let (explicit_books, explicit_series, narrative_books) =
            build_context_memberships(&entities, &explicit_links, &narrative_links);
        let type_map: HashMap<&str, &CodexEntityType> =
            entity_types.iter().map(|t| (t.id.as_str(), t)).collect();
        let series_map: HashMap<&str, &str> = series
            .iter()
            .map(|s| (s.id.as_str(), s.name.as_str()))
            .collect();
        let view_map: HashMap<&str, &str> = views
            .iter()
            .map(|v| (v.entity_id.as_str(), v.last_viewed_at.as_str()))
            .collect();
        let mut field_previews: HashMap<String, String> = HashMap::new();
        for row in field_rows {
            let chunk = extract_field_text(&row.field_type, &row.value_json);
            if chunk.is_empty() {
                continue;
            }
            let entry = field_previews.entry(row.entity_id).or_default();
            if entry.len() < 4000 {
                if !entry.is_empty() {
                    entry.push(' ');
                }
                entry.push_str(&chunk);
            }
        }

        let needle = input
            .query
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(normalize_search);
        let status_filter = input
            .status
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        let type_filter = input
            .entity_type_id
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        let favorites_only = input.favorites_only.unwrap_or(false);
        let entity_ids_filter: Option<HashSet<String>> = input.entity_ids.as_ref().map(|ids| {
            ids.iter()
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .map(str::to_string)
                .collect()
        });

        let coverage_series_books: HashSet<&str> = if coverage_kind == "series" {
            books
                .iter()
                .filter(|b| b.series_id.as_deref() == Some(coverage_id.as_str()))
                .map(|b| b.id.as_str())
                .collect()
        } else {
            HashSet::new()
        };

        let mut ranked: Vec<(u8, u8, String, ContextualCodexEntity)> = Vec::new();
        let mut seen = HashSet::new();
        for entity in entities {
            if !seen.insert(entity.id.clone()) {
                continue;
            }
            if let Some(ref ids) = entity_ids_filter {
                if !ids.contains(&entity.id) {
                    continue;
                }
            }
            let etype = entity
                .entity_type_id
                .as_deref()
                .and_then(|tid| type_map.get(tid).copied());
            if let Some(ref tf) = type_filter {
                let matches_type = entity.entity_type_id.as_deref() == Some(tf.as_str())
                    || etype.is_some_and(|t| t.slug == *tf || t.id == *tf)
                    || entity.kind == *tf;
                if !matches_type {
                    continue;
                }
            }
            if favorites_only && !entity.is_favorite {
                continue;
            }
            if let Some(ref sf) = status_filter {
                if entity.status.as_deref().map(str::trim) != Some(sf.as_str()) {
                    continue;
                }
            }

            let in_active_chapter = chapter_ids.contains(&entity.id);
            let in_coverage = match coverage_kind.as_str() {
                "universe" => true,
                "series" => {
                    owner.series_id.as_deref() == Some(coverage_id.as_str())
                        || entity_in_series(
                            &entity.id,
                            &coverage_id,
                            &coverage_series_books,
                            &explicit_books,
                            &explicit_series,
                            &narrative_books,
                        )
                }
                "book" => {
                    owner.book_id.as_deref() == Some(coverage_id.as_str())
                        || entity_in_book(
                            &entity.id,
                            &coverage_id,
                            &explicit_books,
                            &narrative_books,
                        )
                }
                _ => false,
            };

            let preview = field_previews.get(&entity.id).cloned().unwrap_or_default();
            let (tier_rank, tier_label) = if in_active_chapter {
                (0u8, "chapter")
            } else if in_coverage {
                (1u8, "coverage")
            } else {
                (2u8, "rest_of_owner")
            };

            let name_rank = if let Some(ref q) = needle {
                let norm_name = normalize_search(&entity.name);
                if norm_name == *q {
                    0u8
                } else if norm_name.starts_with(q.as_str()) {
                    1u8
                } else if norm_name.contains(q.as_str()) {
                    2u8
                } else {
                    let haystack = normalize_search(
                        &[
                            entity.role.as_deref().unwrap_or(""),
                            entity.summary.as_deref().unwrap_or(""),
                            entity.status.as_deref().unwrap_or(""),
                            entity.archetype.as_deref().unwrap_or(""),
                            &entity.tags_json,
                            etype.map(|t| t.name.as_str()).unwrap_or(""),
                            etype.map(|t| t.plural_name.as_str()).unwrap_or(""),
                            &preview,
                        ]
                        .join(" "),
                    );
                    if !haystack.contains(q.as_str()) {
                        continue;
                    }
                    3u8
                }
            } else {
                0u8
            };

            let sort_name = normalize_search(&entity.name);
            let ctx_labels = context_labels_for(
                &entity.id,
                &owner,
                &owner_label,
                &series_map,
                &books,
                &explicit_books,
                &explicit_series,
                &narrative_books,
            );
            let item = ContextualCodexEntity {
                entity_type_name: etype.map(|t| t.name.clone()),
                entity_type_icon: etype.map(|t| t.icon.clone()),
                match_tier: tier_label.to_string(),
                in_active_chapter,
                in_coverage,
                explicit_book_ids: sorted_vec(explicit_books.get(&entity.id)),
                explicit_series_ids: sorted_vec(explicit_series.get(&entity.id)),
                narrative_book_ids: sorted_vec(narrative_books.get(&entity.id)),
                context_labels: ctx_labels,
                last_viewed_at: view_map.get(entity.id.as_str()).map(|s| (*s).to_string()),
                searchable_fields_preview: preview.chars().take(240).collect(),
                entity,
            };
            ranked.push((tier_rank, name_rank, sort_name, item));
        }

        ranked.sort_by(|a, b| {
            a.0.cmp(&b.0)
                .then_with(|| a.1.cmp(&b.1))
                .then_with(|| a.2.cmp(&b.2))
                .then_with(|| a.3.entity.id.cmp(&b.3.entity.id))
        });

        let total_count = ranked.len() as i64;
        let offset = input.offset.unwrap_or(0).max(0) as usize;
        let limit = input.limit.unwrap_or(200).clamp(1, 500) as usize;
        let items = ranked
            .into_iter()
            .skip(offset)
            .take(limit)
            .map(|entry| entry.3)
            .collect();

        Ok(ContextualCodexResult {
            owner,
            coverage_kind,
            coverage_id,
            total_count,
            items,
        })
    }

    pub async fn list_entity_work_links(
        &self,
        scope_input: CodexScopeInput,
        entity_id: &str,
    ) -> Result<CodexEntityWorkLinks, AppError> {
        let mut conn = self.pool.acquire().await?;
        let scope = Repo::scope(&mut conn, &scope_input).await?;
        let entity = Repo::entity(&mut conn, &scope, entity_id).await?;
        let (explicit_book_ids, explicit_series_ids, narrative_book_ids) =
            Repo::entity_work_links(&mut conn, &scope.profile_id, entity_id).await?;
        Ok(CodexEntityWorkLinks {
            entity_id: entity.id,
            explicit_book_ids,
            explicit_series_ids,
            narrative_book_ids,
            origin_book_id: entity.origin_book_id,
            origin_series_id: entity.origin_series_id,
        })
    }

    pub async fn set_entity_work_links(
        &self,
        scope_input: CodexScopeInput,
        entity_id: &str,
        input: SetCodexWorkLinksInput,
    ) -> Result<CodexEntityWorkLinks, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        writable(&scope)?;
        let entity = Repo::entity(&mut tx, &scope, entity_id).await?;
        let valid_books: HashSet<String> = Repo::owner_books(&mut tx, &scope)
            .await?
            .into_iter()
            .map(|b| b.id)
            .collect();
        let valid_series: HashSet<String> = Repo::owner_series(&mut tx, &scope)
            .await?
            .into_iter()
            .map(|s| s.id)
            .collect();

        let mut dedup_books = Vec::new();
        for bid in input.book_ids {
            let bid = bid.trim().to_string();
            if bid.is_empty() {
                continue;
            }
            if !valid_books.contains(&bid) {
                return Err(invalid(
                    "O livro selecionado não pertence ao acervo desta ficha.",
                ));
            }
            if !dedup_books.contains(&bid) {
                dedup_books.push(bid);
            }
        }
        let mut dedup_series = Vec::new();
        for sid in input.series_ids {
            let sid = sid.trim().to_string();
            if sid.is_empty() {
                continue;
            }
            if !valid_series.contains(&sid) {
                return Err(invalid(
                    "A série selecionada não pertence ao acervo desta ficha.",
                ));
            }
            if !dedup_series.contains(&sid) {
                dedup_series.push(sid);
            }
        }
        Repo::replace_entity_work_links(
            &mut tx,
            &scope.profile_id,
            entity_id,
            &dedup_books,
            &dedup_series,
        )
        .await?;
        let (explicit_book_ids, explicit_series_ids, narrative_book_ids) =
            Repo::entity_work_links(&mut tx, &scope.profile_id, entity_id).await?;
        tx.commit().await?;
        Ok(CodexEntityWorkLinks {
            entity_id: entity.id,
            explicit_book_ids,
            explicit_series_ids,
            narrative_book_ids,
            origin_book_id: entity.origin_book_id,
            origin_series_id: entity.origin_series_id,
        })
    }

    pub async fn record_entity_view(
        &self,
        scope_input: CodexScopeInput,
        entity_id: &str,
    ) -> Result<Option<CodexEntityView>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let opened = Repo::project_ref(&mut tx, &scope_input).await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        Repo::entity(&mut tx, &scope, entity_id).await?;
        if scope.is_archived {
            tx.commit().await?;
            return Ok(None);
        }
        let view = Repo::record_entity_view(
            &mut tx,
            &scope.profile_id,
            entity_id,
            Some(&opened.kind),
            Some(&opened.id),
        )
        .await?;
        tx.commit().await?;
        Ok(Some(view))
    }

    pub async fn list_recent_views(
        &self,
        scope_input: CodexScopeInput,
        limit: Option<i64>,
    ) -> Result<Vec<CodexEntityView>, AppError> {
        let mut conn = self.pool.acquire().await?;
        let scope = Repo::scope(&mut conn, &scope_input).await?;
        let max_items = limit.unwrap_or(10).clamp(1, 50) as usize;
        let mut views = Repo::owner_entity_views(&mut conn, &scope).await?;
        views.truncate(max_items);
        Ok(views)
    }

    pub async fn quick_create_entity(
        &self,
        input: QuickCreateCodexEntityInput,
    ) -> Result<CodexSheet, AppError> {
        let name = label(&input.name)?;
        let summary = match input.summary {
            Some(value) => text(value)?,
            None => None,
        };
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input.scope).await?;
        writable(&scope)?;
        let request_id = input
            .client_request_id
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        if let Some(ref req_id) = request_id {
            if let Some(existing_id) = lookup_idempotent_entity(&scope.profile_id, req_id) {
                if let Ok(existing_sheet) = Repo::sheet(&mut tx, &scope, &existing_id).await {
                    tx.commit().await?;
                    return Ok(existing_sheet);
                }
            }
        }
        presets::ensure(&mut tx, &scope.profile_id).await?;
        types::ensure_system_types(&mut tx, &scope.profile_id).await?;
        let resolved_type = if let Some(ref type_id) = input.entity_type_id {
            Repo::entity_type(&mut tx, &scope.profile_id, type_id).await?
        } else {
            Repo::entity_type_by_slug(&mut tx, &scope.profile_id, input.kind.as_str())
                .await?
                .ok_or_else(|| invalid("Tipo inicial não encontrado"))?
        };
        let kind = types::parse_family(&resolved_type.family)?;
        let template = if let Some(id) = input.template_id {
            Repo::template(&mut tx, &scope.profile_id, &id).await?
        } else if let Some(ref default_tpl) = resolved_type.default_template_id {
            Repo::template(&mut tx, &scope.profile_id, default_tpl).await?
        } else {
            Repo::templates(&mut tx, &scope.profile_id)
                .await?
                .into_iter()
                .find(|t| t.kind == kind.as_str() && t.preset_key.is_some())
                .ok_or_else(|| invalid("Modelo inicial não encontrado"))?
        };
        if template.kind != kind.as_str() {
            return Err(invalid(
                "O modelo não corresponde à família do tipo da ficha",
            ));
        }

        let valid_books: HashSet<String> = Repo::owner_books(&mut tx, &scope)
            .await?
            .into_iter()
            .map(|b| b.id)
            .collect();
        let valid_series: HashSet<String> = Repo::owner_series(&mut tx, &scope)
            .await?
            .into_iter()
            .map(|s| s.id)
            .collect();

        if let Some(ref bid) = input.associate_book_id {
            if !valid_books.contains(bid) {
                return Err(invalid(
                    "O livro informado para associação não pertence a este acervo.",
                ));
            }
        }
        if let Some(ref sid) = input.associate_series_id {
            if !valid_series.contains(sid) {
                return Err(invalid(
                    "A série informada para associação não pertence a este acervo.",
                ));
            }
        }
        if let Some(ref cid) = input.link_chapter_id {
            if Repo::chapter_belongs_to_owner(&mut tx, &scope, cid)
                .await?
                .is_none()
            {
                return Err(invalid(
                    "O capítulo selecionado não está disponível neste acervo.",
                ));
            }
        }

        let schema: Vec<CodexCategoryInput> =
            serde_json::from_str(&template.schema_json).map_err(|_| invalid("Modelo inválido"))?;
        let id = Uuid::now_v7().to_string();
        Repo::create(&mut tx, &scope, &id, kind, Some(&resolved_type.id), &name).await?;
        if summary.is_some() {
            let mut created = Repo::entity(&mut tx, &scope, &id).await?;
            created.summary = summary;
            Repo::update(&mut tx, &created).await?;
        }
        let schema = structure::prepare(&mut tx, &scope, &id, schema).await?;
        Repo::replace_structure(&mut tx, &id, &schema).await?;
        if let Some(ref bid) = input.associate_book_id {
            Repo::add_entity_work_link(&mut tx, &scope.profile_id, &id, Some(bid), None).await?;
        }
        if let Some(ref sid) = input.associate_series_id {
            Repo::add_entity_work_link(&mut tx, &scope.profile_id, &id, None, Some(sid)).await?;
        }
        if let Some(ref cid) = input.link_chapter_id {
            Repo::link_entity_to_chapter(&mut tx, cid, &id).await?;
        }
        let sheet = Repo::sheet(&mut tx, &scope, &id).await?;
        tx.commit().await?;
        if let Some(ref req_id) = request_id {
            store_idempotent_entity(&scope.profile_id, req_id, &sheet.entity.id);
        }
        Ok(sheet)
    }
}
