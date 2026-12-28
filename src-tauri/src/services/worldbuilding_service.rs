use crate::domain::codex::CodexScopeInput;
use crate::domain::worldbuilding::{
    ChapterPlotMetadata, CreateTimelineEventInput, EntityAppearance, TimelineEvent,
    UpdateChapterPlotInput, UpdateTimelineEventInput, UpdateWritingGoalsInput, WritingGoalsSummary,
};
use crate::error::AppError;
use crate::repositories::codex::CodexRepository;
use crate::repositories::worldbuilding_repository::WorldbuildingRepository as Repo;
use crate::services::chapter_version_policy::word_count;
use sqlx::{SqliteConnection, SqlitePool};

const VALID_STATUSES: [&str; 4] = ["idea", "draft", "revised", "final"];

pub struct WorldbuildingService<'a> {
    pool: &'a SqlitePool,
}

impl<'a> WorldbuildingService<'a> {
    pub fn new(pool: &'a SqlitePool) -> Self {
        Self { pool }
    }

    pub async fn list_book_plot_metadata(
        &self,
        book_id: &str,
    ) -> Result<Vec<ChapterPlotMetadata>, AppError> {
        let mut conn = self.pool.acquire().await?;
        Repo::list_book_plot_metadata_in(&mut conn, book_id).await
    }

    pub async fn update_chapter_plot_metadata(
        &self,
        chapter_id: &str,
        mut input: UpdateChapterPlotInput,
    ) -> Result<ChapterPlotMetadata, AppError> {
        if !VALID_STATUSES.contains(&input.plot_status.as_str()) {
            return Err(AppError::Validation("Status de capítulo inválido.".into()));
        }
        input.plot_act = input.plot_act.trim().to_owned();
        if input.plot_act.is_empty() || input.plot_act.chars().count() > 80 {
            return Err(AppError::Validation(
                "O ato do capítulo deve conter entre 1 e 80 caracteres.".into(),
            ));
        }
        if input.synopsis.len() > 4_000 {
            return Err(AppError::Validation(
                "A sinopse do capítulo ultrapassa o limite de 4.000 caracteres.".into(),
            ));
        }
        input.pov_entity_id = input
            .pov_entity_id
            .map(|s| s.trim().to_owned())
            .filter(|s| !s.is_empty());
        input.location_entity_id = input
            .location_entity_id
            .map(|s| s.trim().to_owned())
            .filter(|s| !s.is_empty());
        let mut deduped = Vec::new();
        for eid in input.linked_entity_ids {
            let trimmed = eid.trim().to_owned();
            if !trimmed.is_empty() && !deduped.contains(&trimmed) {
                deduped.push(trimmed);
            }
        }
        if deduped.len() > 100 {
            return Err(AppError::Validation(
                "Vincule no máximo 100 fichas por capítulo.".into(),
            ));
        }
        input.linked_entity_ids = deduped;

        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let saved = Repo::upsert_chapter_plot_in(&mut tx, chapter_id, &input).await?;
        tx.commit().await?;
        Ok(saved)
    }

    pub async fn list_entity_appearances(
        &self,
        scope_input: CodexScopeInput,
        entity_id: &str,
    ) -> Result<Vec<EntityAppearance>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        CodexRepository::sheet(&mut tx, &scope, entity_id).await?;
        let list = Repo::list_entity_appearances_in(&mut tx, entity_id).await?;
        tx.commit().await?;
        Ok(list)
    }

    pub async fn get_writing_goals_summary(
        &self,
        profile_id: &str,
        book_id: Option<&str>,
    ) -> Result<WritingGoalsSummary, AppError> {
        let mut conn = self.pool.acquire().await?;
        let daily_word_goal = Repo::get_daily_goal_in(&mut conn, profile_id).await?;
        let today_words = Repo::get_today_words_in(&mut conn, profile_id).await?;
        let (book_word_goal, book_total_words) = if let Some(bid) = book_id {
            let goal = Repo::get_book_goal_in(&mut conn, profile_id, bid).await?;
            let contents = Repo::book_chapter_contents_in(&mut conn, bid).await?;
            let total: i64 = contents.iter().map(|c| word_count(c)).sum();
            (goal, total)
        } else {
            (0, 0)
        };
        Ok(WritingGoalsSummary {
            profile_id: profile_id.to_owned(),
            daily_word_goal,
            today_words,
            book_id: book_id.map(str::to_owned),
            book_word_goal,
            book_total_words,
        })
    }

    pub async fn update_writing_goals(
        &self,
        input: UpdateWritingGoalsInput,
    ) -> Result<WritingGoalsSummary, AppError> {
        if let Some(d) = input.daily_word_goal {
            if !(0..=1_000_000).contains(&d) {
                return Err(AppError::Validation("Meta diária inválida.".into()));
            }
        }
        if let Some(b) = input.book_word_goal {
            if !(0..=10_000_000).contains(&b) {
                return Err(AppError::Validation("Meta do livro inválida.".into()));
            }
        }
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        if let Some(d) = input.daily_word_goal {
            Repo::set_daily_goal_in(&mut tx, &input.profile_id, d).await?;
        }
        if let (Some(ref bid), Some(goal)) = (&input.book_id, input.book_word_goal) {
            Repo::set_book_goal_in(&mut tx, &input.profile_id, bid, goal).await?;
        }
        tx.commit().await?;
        self.get_writing_goals_summary(&input.profile_id, input.book_id.as_deref())
            .await
    }

    pub async fn record_chapter_words_in(
        conn: &mut SqliteConnection,
        book_id: &str,
        previous_json: &str,
        next_json: &str,
    ) -> Result<(), AppError> {
        let delta = word_count(next_json) - word_count(previous_json);
        if delta <= 0 {
            return Ok(());
        }
        let row: Option<(String,)> =
            sqlx::query_as("SELECT profile_id FROM books WHERE id = ?1 AND deleted_at IS NULL")
                .bind(book_id)
                .fetch_optional(&mut *conn)
                .await?;
        if let Some((profile_id,)) = row {
            Repo::add_today_words_in(conn, &profile_id, delta).await?;
        }
        Ok(())
    }

    fn validate_timeline_fields(
        title: &str,
        era_label: &str,
        description: &str,
        entity_ids: &[String],
    ) -> Result<(String, String, String, String), AppError> {
        let t = title.trim().to_owned();
        if t.is_empty() || t.chars().count() > 160 {
            return Err(AppError::Validation(
                "O título do evento deve conter entre 1 e 160 caracteres.".into(),
            ));
        }
        let era = era_label.trim().to_owned();
        if era.chars().count() > 120 {
            return Err(AppError::Validation(
                "A data/era do evento ultrapassa 120 caracteres.".into(),
            ));
        }
        let desc = description.trim().to_owned();
        if desc.len() > 8_000 {
            return Err(AppError::Validation(
                "A descrição do evento ultrapassa o limite de 8.000 caracteres.".into(),
            ));
        }
        let mut clean_ids = Vec::new();
        for id in entity_ids {
            let trimmed = id.trim().to_owned();
            if !trimmed.is_empty() && !clean_ids.contains(&trimmed) {
                clean_ids.push(trimmed);
            }
        }
        if clean_ids.len() > 100 {
            return Err(AppError::Validation(
                "Vincule no máximo 100 fichas por evento.".into(),
            ));
        }
        let json = serde_json::to_string(&clean_ids)
            .map_err(|_| AppError::Validation("Lista de fichas inválida.".into()))?;
        Ok((t, era, desc, json))
    }

    pub async fn list_timeline_events(
        &self,
        scope_input: CodexScopeInput,
    ) -> Result<Vec<TimelineEvent>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        let events = Repo::list_timeline_events_in(&mut tx, &scope).await?;
        tx.commit().await?;
        Ok(events)
    }

    pub async fn create_timeline_event(
        &self,
        scope_input: CodexScopeInput,
        input: CreateTimelineEventInput,
    ) -> Result<TimelineEvent, AppError> {
        let (title, era, desc, entity_json) = Self::validate_timeline_fields(
            &input.title,
            &input.era_label,
            &input.description,
            &input.entity_ids,
        )?;
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        if scope.is_archived {
            return Err(AppError::Validation(
                "Este contexto está arquivado e não permite criar eventos.".into(),
            ));
        }
        let chapter_id = input
            .chapter_id
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty());
        let created = Repo::create_timeline_event_in(
            &mut tx,
            &scope,
            &title,
            &era,
            &desc,
            chapter_id,
            &entity_json,
        )
        .await?;
        tx.commit().await?;
        Ok(created)
    }

    pub async fn update_timeline_event(
        &self,
        scope_input: CodexScopeInput,
        event_id: &str,
        input: UpdateTimelineEventInput,
    ) -> Result<TimelineEvent, AppError> {
        let (title, era, desc, entity_json) = Self::validate_timeline_fields(
            &input.title,
            &input.era_label,
            &input.description,
            &input.entity_ids,
        )?;
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        if scope.is_archived {
            return Err(AppError::Validation(
                "Este contexto está arquivado e não permite editar eventos.".into(),
            ));
        }
        let chapter_id = input
            .chapter_id
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty());
        let updated = Repo::update_timeline_event_in(
            &mut tx,
            &scope,
            event_id,
            &title,
            &era,
            &desc,
            chapter_id,
            &entity_json,
        )
        .await?;
        tx.commit().await?;
        Ok(updated)
    }

    pub async fn reorder_timeline_events(
        &self,
        scope_input: CodexScopeInput,
        ordered_ids: Vec<String>,
    ) -> Result<Vec<TimelineEvent>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        if scope.is_archived {
            return Err(AppError::Validation(
                "Este contexto está arquivado e não permite reordenar eventos.".into(),
            ));
        }
        let current = Repo::list_timeline_events_in(&mut tx, &scope).await?;
        let ids: std::collections::HashSet<_> = ordered_ids.iter().collect();
        if ids.len() != ordered_ids.len()
            || ids.len() != current.len()
            || current.iter().any(|event| !ids.contains(&event.id))
        {
            return Err(AppError::Validation(
                "A lista de eventos mudou. Atualize antes de reordenar.".into(),
            ));
        }
        Repo::reorder_timeline_events_in(&mut tx, &scope, &ordered_ids).await?;
        let list = Repo::list_timeline_events_in(&mut tx, &scope).await?;
        tx.commit().await?;
        Ok(list)
    }

    pub async fn delete_timeline_event(
        &self,
        scope_input: CodexScopeInput,
        event_id: &str,
    ) -> Result<bool, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = CodexRepository::scope(&mut tx, &scope_input).await?;
        if scope.is_archived {
            return Err(AppError::Validation(
                "Este contexto está arquivado e não permite excluir eventos.".into(),
            ));
        }
        let deleted = Repo::delete_timeline_event_in(&mut tx, &scope, event_id).await?;
        tx.commit().await?;
        Ok(deleted)
    }
}

#[cfg(test)]
#[path = "worldbuilding_tests.rs"]
mod tests;
