pub mod commands;
pub mod database;
pub mod domain;
pub mod error;
pub mod repositories;
pub mod services;
pub mod state;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let handle = app.handle().clone();

            // Resolve o diretório seguro de armazenamento do app
            let app_dir = handle
                .path()
                .app_data_dir()
                .expect("Falha ao obter app_data_dir");

            tauri::async_runtime::block_on(async move {
                let pool = database::init_pool(&handle)
                    .await
                    .expect("Falha ao inicializar o banco de dados");

                app.manage(state::AppState {
                    db_pool: pool,
                    storage_dir: app_dir,
                });
            });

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
            commands::codex::documents::get_or_create_codex_document,
            commands::codex::documents::save_codex_document,
            commands::codex::documents::create_codex_document_version,
            commands::codex::documents::list_codex_document_versions,
            commands::codex::documents::get_codex_document_version,
            commands::codex::documents::restore_codex_document_version,
            commands::codex::documents::delete_codex_document_version,
            commands::codex::documents::set_codex_document_track_changes,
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
            // Imagens e Capas
            commands::image_asset_commands::import_image_asset,
            commands::image_asset_commands::list_image_assets,
            commands::image_asset_commands::set_book_card_image,
            commands::image_asset_commands::get_image_file_path,
            commands::image_asset_commands::read_image_data_url,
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
        .run(tauri::generate_context!())
        .expect("Erro ao executar aplicação Tauri");
}
