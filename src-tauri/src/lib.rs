pub mod commands;
pub mod database;
pub mod domain;
pub mod error;
pub mod repositories;
pub mod services;
pub mod state;

use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use tauri::Manager;
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};

fn write_startup_error_log(preferred_dir: Option<&Path>, error: &str) -> Option<PathBuf> {
    let log_path = match preferred_dir {
        Some(dir) if fs::create_dir_all(dir).is_ok() => dir.join("startup-error.log"),
        _ => std::env::temp_dir().join("my-book-writer-startup-error.log"),
    };
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_path)
        .ok()?;
    let _ = writeln!(file, "[unix:{timestamp}] startup error: {error}");
    Some(log_path)
}

fn report_startup_failure(app: &tauri::App, preferred_dir: Option<&Path>, detail: &str) {
    let log_path = write_startup_error_log(preferred_dir, detail);
    let log_note = match log_path {
        Some(path) => format!("\n\nDetalhes gravados em:\n{}", path.display()),
        None => String::new(),
    };
    let message =
        format!("Não foi possível iniciar o My Book Writer.\n\nCausa: {detail}{log_note}");
    app.dialog()
        .message(message)
        .title("My Book Writer — Erro ao iniciar")
        .kind(MessageDialogKind::Error)
        .blocking_show();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let handle = app.handle().clone();

            // Resolve o diretório seguro de armazenamento do app
            let app_dir = match handle.path().app_data_dir() {
                Ok(dir) => dir,
                Err(error) => {
                    let detail = format!("Falha ao obter diretório de dados do app: {error}");
                    report_startup_failure(app, None, &detail);
                    return Err(detail.into());
                }
            };

            let pool_result =
                tauri::async_runtime::block_on(async { database::init_pool(&handle).await });
            let pool = match pool_result {
                Ok(pool) => pool,
                Err(error) => {
                    let detail = format!("Falha ao inicializar o banco de dados local: {error}");
                    report_startup_failure(app, Some(&app_dir), &detail);
                    return Err(detail.into());
                }
            };

            // Limpeza não-bloqueante de ativos temporários órfãos após encerramentos abruptos (C05)
            let cleanup_pool = pool.clone();
            let cleanup_dir = app_dir.clone();
            tauri::async_runtime::spawn(async move {
                let svc = services::image_asset_service::ImageAssetService::new(
                    &cleanup_pool,
                    &cleanup_dir,
                );
                if let Err(error) = svc.cleanup_orphaned_staging(None, 86_400).await {
                    eprintln!("AssetService: startup staging cleanup failed: {error}");
                }
            });

            app.manage(state::AppState {
                db_pool: pool,
                storage_dir: app_dir,
            });

            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Livros
            commands::book_commands::create_book,
            commands::book_commands::list_books,
            commands::book_commands::get_book_by_id,
            commands::book_commands::update_book,
            commands::book_commands::delete_book,
            commands::export_commands::get_pdf_export_info,
            commands::export_commands::export_book_pdf,
            commands::export_commands::export_book_epub,
            commands::export_commands::export_book_docx,
            // Universos Literários
            commands::universe_commands::create_universe,
            commands::universe_commands::list_universes,
            commands::universe_commands::get_universe_by_id,
            commands::universe_commands::update_universe,
            commands::universe_commands::reorder_universes,
            commands::universe_commands::delete_universe,
            // Séries de Livros
            commands::series_commands::create_series,
            commands::series_commands::list_series,
            commands::series_commands::get_series_by_id,
            commands::series_commands::update_series,
            commands::series_commands::reorder_series,
            commands::series_commands::reorder_series_books,
            commands::series_commands::delete_series,
            // Códice local
            commands::codex::gallery::import_codex_image,
            commands::codex::gallery::read_codex_image,
            commands::codex::gallery::update_codex_image,
            commands::codex::gallery::delete_codex_image,
            commands::codex::scopes::resolve_codex_scope,
            commands::codex::scopes::list_codex_contexts,
            commands::codex::entities::list_codex_entities,
            commands::codex::entities::get_codex_sheet,
            commands::codex::entities::create_codex_entity,
            commands::codex::entities::update_codex_entity,
            commands::codex::entities::delete_codex_entity,
            commands::codex::entities::save_codex_structure,
            commands::codex::templates::list_codex_templates,
            commands::codex::templates::save_codex_template,
            commands::codex::templates::delete_codex_template,
            commands::codex::types::list_codex_entity_types,
            commands::codex::types::create_codex_entity_type,
            commands::codex::types::update_codex_entity_type,
            commands::codex::types::delete_codex_entity_type,
            commands::codex::types::toggle_codex_entity_favorite,
            commands::codex::documents::get_or_create_codex_document,
            commands::codex::documents::save_codex_document,
            commands::codex::documents::create_codex_document_version,
            commands::codex::documents::list_codex_document_versions,
            commands::codex::documents::get_codex_document_version,
            commands::codex::documents::restore_codex_document_version,
            commands::codex::documents::delete_codex_document_version,
            commands::codex::documents::set_codex_document_track_changes,
            commands::codex::drafts::list_codex_drafts,
            commands::codex::drafts::get_codex_draft,
            commands::codex::drafts::save_codex_draft,
            commands::codex::drafts::discard_codex_draft,
            commands::codex::drafts::complete_codex_draft,
            commands::codex::context::resolve_codex_context_tree,
            commands::codex::context::list_contextual_codex_entities,
            commands::codex::context::list_codex_entity_work_links,
            commands::codex::context::set_codex_entity_work_links,
            commands::codex::context::record_codex_entity_view,
            commands::codex::context::list_recent_codex_views,
            commands::codex::context::quick_create_codex_entity,
            commands::codex::resume::record_book_writing_resume,
            commands::codex::resume::get_book_writing_resume,
            commands::codex::resume::get_latest_writing_resume,
            commands::codex::resume::get_codex_panel_preferences,
            commands::codex::resume::save_codex_panel_preferences,
            // Elementos Pré-textuais (Front Matter)
            commands::front_matter_commands::get_book_front_matter,
            commands::front_matter_commands::save_book_front_matter,
            // Perfil
            commands::profile_commands::get_profile,
            commands::profile_commands::update_profile,
            // Catálogos
            commands::catalog_commands::list_book_formats,
            commands::catalog_commands::list_font_presets,
            // Capítulos
            commands::chapter_commands::create_chapter,
            commands::chapter_commands::list_chapters,
            commands::chapter_commands::get_chapter_by_id,
            commands::chapter_commands::update_chapter_title,
            commands::chapter_commands::update_chapter_type,
            commands::chapter_commands::save_chapter_content,
            commands::chapter_commands::reorder_chapters,
            commands::chapter_commands::delete_chapter,
            // Imagens, Capas e Ativos Compartilhados (C05)
            commands::image_asset_commands::import_image_asset,
            commands::image_asset_commands::list_image_assets,
            commands::image_asset_commands::set_book_card_image,
            commands::image_asset_commands::get_image_file_path,
            commands::image_asset_commands::read_image_data_url,
            commands::image_asset_commands::stage_shared_asset,
            commands::image_asset_commands::commit_staged_asset,
            commands::image_asset_commands::cancel_staged_asset,
            commands::image_asset_commands::import_shared_asset,
            commands::image_asset_commands::get_shared_asset,
            commands::image_asset_commands::list_owner_assets,
            commands::image_asset_commands::attach_asset_reference,
            commands::image_asset_commands::detach_asset_reference,
            commands::image_asset_commands::list_asset_references,
            commands::image_asset_commands::read_asset_media,
            commands::image_asset_commands::cleanup_orphaned_staging_assets,
            // Revisão e Comentários
            commands::review_commands::create_review_comment,
            commands::review_commands::list_review_comments,
            commands::review_commands::update_review_comment,
            commands::review_commands::delete_review_comment,
            commands::review_commands::resolve_review_comment,
            commands::review_commands::reopen_review_comment,
            commands::review_commands::get_review_progress,
            commands::review_commands::mark_review_progress,
            // Histórico de Versões e Track Changes
            commands::chapter_version_commands::create_chapter_version,
            commands::chapter_version_commands::list_chapter_versions,
            commands::chapter_version_commands::get_chapter_version,
            commands::chapter_version_commands::restore_chapter_version,
            commands::chapter_version_commands::delete_chapter_version,
            commands::chapter_version_commands::set_chapter_track_changes,
            commands::chapter_version_commands::checkpoint_chapter_history,
            // Backup & Banco de Dados SQLite
            commands::backup_commands::get_database_stats,
            commands::backup_commands::export_database_backup,
            commands::backup_commands::import_database_backup,
            // Trama, Vínculos Capítulo ↔ Códice, Metas de Escrita e Linha do Tempo (Fase 4)
            commands::worldbuilding_commands::list_book_plot_metadata,
            commands::worldbuilding_commands::update_chapter_plot_metadata,
            commands::worldbuilding_commands::list_entity_appearances,
            commands::worldbuilding_commands::get_writing_goals_summary,
            commands::worldbuilding_commands::update_writing_goals,
            commands::worldbuilding_commands::list_timeline_events,
            commands::worldbuilding_commands::create_timeline_event,
            commands::worldbuilding_commands::update_timeline_event,
            commands::worldbuilding_commands::reorder_timeline_events,
            commands::worldbuilding_commands::delete_timeline_event,
        ])
        .run(tauri::generate_context!());

    if let Err(error) = result {
        let detail = format!("Erro ao executar aplicação Tauri: {error}");
        let _ = write_startup_error_log(None, &detail);
        eprintln!("{detail}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod startup_tests {
    use super::write_startup_error_log;

    #[test]
    fn startup_error_log_is_written_to_preferred_directory() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("nested-app-data");
        let log_path = write_startup_error_log(Some(&target), "erro sintetico de boot").unwrap();
        assert_eq!(log_path, target.join("startup-error.log"));
        let contents = std::fs::read_to_string(&log_path).unwrap();
        assert!(contents.contains("erro sintetico de boot"));
    }
}
