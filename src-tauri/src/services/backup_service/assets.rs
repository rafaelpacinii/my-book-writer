//! Leitura, conferência e instalação das imagens referenciadas por `image_assets`.

use super::{backup_error, package::Package};
use crate::error::AppError;
use crate::repositories::backup_repository::StoredAsset;
use sha2::{Digest, Sha256};
use std::fs;
use std::io;
use std::path::{Component, Path, PathBuf};

/// Aceita somente chaves relativas sob `images/`, sem `..`, raiz ou separador Windows.
pub fn safe_relative(storage_key: &str) -> Result<PathBuf, AppError> {
    let path = Path::new(storage_key);
    let valid = storage_key.starts_with("images/")
        && !storage_key.contains('\\')
        && !storage_key.contains(':')
        && path.components().all(|c| matches!(c, Component::Normal(_)));
    if valid {
        Ok(path.to_path_buf())
    } else {
        eprintln!("Backup: unsafe storage key rejected: {storage_key}");
        Err(AppError::Backup(
            "O backup contém uma referência de imagem com caminho inválido e não foi aplicado."
                .into(),
        ))
    }
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes)
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

fn matches(asset: &StoredAsset, bytes: &[u8]) -> bool {
    i64::try_from(bytes.len()).ok() == Some(asset.byte_size)
        && sha256_hex(bytes).eq_ignore_ascii_case(&asset.sha256)
}

/// Lê a imagem local. `None` quando ausente, ilegível ou com conteúdo divergente.
pub fn read_verified(storage_dir: &Path, asset: &StoredAsset) -> Result<Option<Vec<u8>>, AppError> {
    let path = storage_dir.join(safe_relative(&asset.storage_key)?);
    match fs::read(&path) {
        Ok(bytes) if matches(asset, &bytes) => Ok(Some(bytes)),
        Ok(_) => {
            eprintln!("Backup: asset hash mismatch: {}", asset.storage_key);
            Ok(None)
        }
        Err(e) => {
            if e.kind() != io::ErrorKind::NotFound {
                eprintln!("Backup: asset unreadable {}: {e}", asset.storage_key);
            }
            Ok(None)
        }
    }
}

pub struct StagedAssets {
    pub files: Vec<(PathBuf, PathBuf)>,
    pub missing: usize,
}

/// Extrai e confere todas as imagens antes de qualquer alteração nos dados atuais.
pub fn stage(
    package: Option<&mut Package>,
    rows: &[StoredAsset],
    storage_dir: &Path,
    staging_dir: &Path,
) -> Result<StagedAssets, AppError> {
    let mut staged = StagedAssets {
        files: Vec::new(),
        missing: 0,
    };
    let mut package = package;
    for asset in rows {
        let relative = safe_relative(&asset.storage_key)?;
        let bytes = match package.as_deref_mut() {
            Some(package) => package.read_asset(asset)?,
            None => None,
        };
        match bytes {
            Some(bytes) if matches(asset, &bytes) => {
                let temp = staging_dir.join("assets").join(&relative);
                write_new(&temp, &bytes)?;
                staged.files.push((temp, storage_dir.join(&relative)));
            }
            Some(_) => {
                return Err(AppError::Backup(
                    "Uma imagem do backup não confere com o registro original (SHA-256). Nada foi alterado."
                        .into(),
                ))
            }
            None if storage_dir.join(&relative).is_file() => {}
            None => staged.missing += 1,
        }
    }
    Ok(staged)
}

/// Move as imagens conferidas para o armazenamento. É aditivo: arquivos atuais
/// não referenciados pelo backup permanecem no disco.
pub fn install(staged: &StagedAssets) -> Result<(), AppError> {
    for (temp, target) in &staged.files {
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| backup_error("Não foi possível criar a pasta de imagens.", e))?;
        }
        // `rename` substitui o destino atomicamente (MOVEFILE_REPLACE_EXISTING no Windows).
        fs::rename(temp, target)
            .map_err(|e| backup_error("Não foi possível restaurar uma imagem.", e))?;
    }
    Ok(())
}

fn write_new(path: &Path, bytes: &[u8]) -> Result<(), AppError> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| backup_error("Não foi possível preparar as imagens do backup.", e))?;
    }
    fs::write(path, bytes)
        .map_err(|e| backup_error("Não foi possível preparar as imagens do backup.", e))
}
