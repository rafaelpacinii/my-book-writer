//! Diálogos nativos de origem/destino. Caminhos não chegam pelo IPC.

use super::{backup_error, package::EXTENSION};
use crate::error::AppError;
use std::path::PathBuf;
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

pub async fn pick_destination(
    app: &AppHandle,
    filename: String,
) -> Result<Option<PathBuf>, AppError> {
    let handle = app.clone();
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        handle
            .dialog()
            .file()
            .set_title("Exportar backup completo")
            .add_filter("Backup do My Book Writer (.mbwbackup)", &[EXTENSION])
            .set_file_name(filename)
            .blocking_save_file()
    })
    .await
    .map_err(|e| backup_error("Não foi possível abrir o diálogo de salvamento.", e))?;
    into_path(chosen)
}

pub async fn pick_source(app: &AppHandle) -> Result<Option<PathBuf>, AppError> {
    let handle = app.clone();
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        handle
            .dialog()
            .file()
            .set_title("Selecionar backup para restaurar")
            .add_filter("Backup do My Book Writer", &[EXTENSION, "sqlite", "db"])
            .blocking_pick_file()
    })
    .await
    .map_err(|e| backup_error("Não foi possível abrir o diálogo de seleção.", e))?;
    into_path(chosen)
}

fn into_path(chosen: Option<FilePath>) -> Result<Option<PathBuf>, AppError> {
    chosen
        .map(|path| {
            path.into_path()
                .map_err(|e| backup_error("O caminho selecionado é inválido.", e))
        })
        .transpose()
}
