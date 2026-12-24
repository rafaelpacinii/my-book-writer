use super::{validation, CodexService};
use crate::domain::codex::{
    CodexDocument, CodexDocumentVersion, CodexDocumentVersionSummary, CodexScopeInput,
    SaveCodexDocumentInput,
};
use crate::error::AppError;
use crate::repositories::codex::CodexRepository as Repo;
use crate::services::chapter_version_policy::{is_restorable, needs_snapshot, word_count};
use sqlx::SqliteConnection;

impl<'a> CodexService<'a> {
    pub async fn get_or_create_document(
        &self,
        input: CodexScopeInput,
        entity_id: &str,
        field_id: &str,
    ) -> Result<CodexDocument, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &input).await?;
        let label = Repo::verify_document_field_in(&mut tx, &scope, entity_id, field_id).await?;
        let doc = if let Some(existing) = Repo::find_document_by_field_in(&mut tx, field_id).await?
        {
            existing
        } else {
            validation::writable(&scope)?;
            Repo::create_document_in(&mut tx, entity_id, field_id, &label, r#"{"text":""}"#).await?
        };
        tx.commit().await?;
        Ok(doc)
    }

    async fn auto_document_snapshot_in(
        conn: &mut SqliteConnection,
        doc: &CodexDocument,
    ) -> Result<Option<CodexDocumentVersion>, AppError> {
        if !doc.track_changes_enabled {
            return Ok(None);
        }
        let latest = Repo::latest_document_version_in(conn, &doc.id).await?;
        let should_create = if let Some(last) = latest {
            let seconds = Repo::document_version_seconds_in(conn, &last.id).await?;
            needs_snapshot(&last.content_json, &doc.content_json, seconds)
        } else {
            true
        };
        if should_create {
            Ok(Some(
                Repo::create_document_version_in(
                    conn,
                    doc,
                    Some("Snapshot automático"),
                    word_count(&doc.content_json),
                )
                .await?,
            ))
        } else {
            Ok(None)
        }
    }

    pub async fn save_document(
        &self,
        scope_input: CodexScopeInput,
        document_id: &str,
        input: SaveCodexDocumentInput,
    ) -> Result<CodexDocument, AppError> {
        let title = validation::label(&input.title)?;
        if !is_restorable(&input.content_json) {
            return Err(validation::invalid("Conteúdo do documento inválido"));
        }
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        validation::writable(&scope)?;
        Repo::find_scoped_document_in(&mut tx, &scope, document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let updated = Repo::save_document_in(
            &mut tx,
            document_id,
            input.expected_revision,
            &title,
            &input.content_json,
        )
        .await?
        .ok_or_else(|| {
            validation::invalid(
                "Conflito de edição: o documento foi modificado por outra operação.",
            )
        })?;
        Self::auto_document_snapshot_in(&mut tx, &updated).await?;
        tx.commit().await?;
        Ok(updated)
    }

    pub async fn create_document_version(
        &self,
        scope_input: CodexScopeInput,
        document_id: &str,
        description: Option<&str>,
    ) -> Result<CodexDocumentVersion, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        validation::writable(&scope)?;
        let doc = Repo::find_scoped_document_in(&mut tx, &scope, document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let desc = description.map(str::trim).filter(|s| !s.is_empty());
        let version =
            Repo::create_document_version_in(&mut tx, &doc, desc, word_count(&doc.content_json))
                .await?;
        tx.commit().await?;
        Ok(version)
    }

    pub async fn list_document_versions(
        &self,
        scope_input: CodexScopeInput,
        document_id: &str,
    ) -> Result<Vec<CodexDocumentVersionSummary>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        Repo::find_scoped_document_in(&mut tx, &scope, document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let versions = Repo::list_document_versions_in(&mut tx, document_id).await?;
        tx.commit().await?;
        Ok(versions)
    }

    pub async fn get_document_version(
        &self,
        scope_input: CodexScopeInput,
        version_id: &str,
    ) -> Result<Option<CodexDocumentVersion>, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        let Some(version) = Repo::find_document_version_in(&mut tx, version_id).await? else {
            tx.commit().await?;
            return Ok(None);
        };
        Repo::find_scoped_document_in(&mut tx, &scope, &version.document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        tx.commit().await?;
        Ok(Some(version))
    }

    pub async fn restore_document_version(
        &self,
        scope_input: CodexScopeInput,
        document_id: &str,
        version_id: &str,
        expected_revision: i64,
    ) -> Result<CodexDocument, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        validation::writable(&scope)?;
        let current = Repo::find_scoped_document_in(&mut tx, &scope, document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let version = Repo::find_document_version_in(&mut tx, version_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Versão não encontrada".into()))?;
        if version.document_id != document_id {
            return Err(validation::invalid(
                "A versão não pertence ao documento selecionado",
            ));
        }
        if !is_restorable(&version.content_json) {
            return Err(validation::invalid(
                "O conteúdo desta versão é inválido e não pode ser restaurado.",
            ));
        }
        let updated = Repo::save_document_in(
            &mut tx,
            document_id,
            expected_revision,
            &current.title,
            &version.content_json,
        )
        .await?
        .ok_or_else(|| {
            validation::invalid(
                "O documento mudou desde que o histórico foi aberto. Atualize antes de restaurar.",
            )
        })?;
        let safety_desc = format!("Antes de restaurar versão #{}", version.version_number);
        Repo::create_document_version_in(
            &mut tx,
            &current,
            Some(&safety_desc),
            word_count(&current.content_json),
        )
        .await?;
        tx.commit().await?;
        Ok(updated)
    }

    pub async fn delete_document_version(
        &self,
        scope_input: CodexScopeInput,
        version_id: &str,
    ) -> Result<bool, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        validation::writable(&scope)?;
        let Some(version) = Repo::find_document_version_in(&mut tx, version_id).await? else {
            tx.commit().await?;
            return Ok(false);
        };
        Repo::find_scoped_document_in(&mut tx, &scope, &version.document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let deleted = Repo::delete_document_version_in(&mut tx, version_id).await?;
        tx.commit().await?;
        Ok(deleted)
    }

    pub async fn set_document_track_changes(
        &self,
        scope_input: CodexScopeInput,
        document_id: &str,
        enabled: bool,
    ) -> Result<CodexDocument, AppError> {
        let mut tx = self.pool.begin_with("BEGIN IMMEDIATE").await?;
        let scope = Repo::scope(&mut tx, &scope_input).await?;
        validation::writable(&scope)?;
        Repo::find_scoped_document_in(&mut tx, &scope, document_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Documento narrativo não encontrado".into()))?;
        let doc = Repo::set_document_track_in(&mut tx, document_id, enabled).await?;
        if enabled {
            let latest = Repo::latest_document_version_in(&mut tx, document_id).await?;
            if latest.is_none_or(|last| last.content_json != doc.content_json) {
                Repo::create_document_version_in(
                    &mut tx,
                    &doc,
                    Some("Início do rastreamento"),
                    word_count(&doc.content_json),
                )
                .await?;
            }
        }
        tx.commit().await?;
        Ok(doc)
    }
}
