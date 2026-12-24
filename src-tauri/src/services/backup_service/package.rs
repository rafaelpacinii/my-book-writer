//! Formato `.mbwbackup`: ZIP com manifesto, banco SQLite e imagens locais.

use super::{assets, backup_error};
use crate::error::AppError;
use crate::repositories::backup_repository::StoredAsset;
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::path::Path;
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

pub const FORMAT: &str = "my-book-writer-backup";
pub const FORMAT_VERSION: u32 = 1;
pub const EXTENSION: &str = "mbwbackup";
pub const MANIFEST_ENTRY: &str = "manifest.json";
pub const DATABASE_ENTRY: &str = "database.sqlite";
const ASSET_PREFIX: &str = "assets/";
const ZIP_MAGIC: &[u8; 4] = b"PK\x03\x04";
const SQLITE_MAGIC: &[u8; 16] = b"SQLite format 3\0";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Manifest {
    pub format: String,
    pub format_version: u32,
    pub app_version: String,
    pub schema_version: i64,
    pub created_at_unix: u64,
    pub assets: Vec<String>,
    pub missing_assets: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SourceKind {
    Package,
    LegacySqlite,
}

pub fn detect(path: &Path) -> Result<SourceKind, AppError> {
    let mut header = [0u8; 16];
    let read = File::open(path)
        .and_then(|mut file| read_up_to(&mut file, &mut header))
        .map_err(|e| backup_error("Não foi possível ler o arquivo selecionado.", e))?;
    if read >= 4 && &header[..4] == ZIP_MAGIC {
        Ok(SourceKind::Package)
    } else if read == 16 && &header == SQLITE_MAGIC {
        Ok(SourceKind::LegacySqlite)
    } else {
        Err(AppError::Backup(
            "O arquivo selecionado não é um backup do My Book Writer (.mbwbackup ou .sqlite)."
                .into(),
        ))
    }
}

fn read_up_to(file: &mut File, buffer: &mut [u8]) -> io::Result<usize> {
    let mut total = 0;
    while total < buffer.len() {
        match file.read(&mut buffer[total..])? {
            0 => break,
            n => total += n,
        }
    }
    Ok(total)
}

pub struct PackageSummary {
    pub included: usize,
    pub missing: usize,
}

/// Escreve o pacote em `target`. Imagens ausentes ou com hash divergente ficam
/// fora do pacote e são listadas no manifesto.
pub fn write(
    target: &Path,
    database: &Path,
    asset_rows: &[StoredAsset],
    storage_dir: &Path,
    schema_version: i64,
    created_at_unix: u64,
) -> Result<PackageSummary, AppError> {
    let file = File::create(target)
        .map_err(|e| backup_error("Não foi possível criar o arquivo de backup no destino.", e))?;
    let mut zip = ZipWriter::new(file);
    let deflated = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Deflated)
        .large_file(true);
    let stored = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
    let failed = |e: &dyn std::fmt::Display| backup_error("Falha ao gravar o pacote de backup.", e);

    zip.start_file(DATABASE_ENTRY, deflated)
        .map_err(|e| failed(&e))?;
    let mut db = File::open(database).map_err(|e| failed(&e))?;
    io::copy(&mut db, &mut zip).map_err(|e| failed(&e))?;

    let mut included = Vec::new();
    let mut missing = Vec::new();
    for asset in asset_rows {
        match assets::read_verified(storage_dir, asset)? {
            Some(bytes) => {
                zip.start_file(entry_name(&asset.storage_key), stored)
                    .map_err(|e| failed(&e))?;
                zip.write_all(&bytes).map_err(|e| failed(&e))?;
                included.push(asset.storage_key.clone());
            }
            None => missing.push(asset.storage_key.clone()),
        }
    }

    let manifest = Manifest {
        format: FORMAT.into(),
        format_version: FORMAT_VERSION,
        app_version: env!("CARGO_PKG_VERSION").into(),
        schema_version,
        created_at_unix,
        assets: included.clone(),
        missing_assets: missing.clone(),
    };
    zip.start_file(MANIFEST_ENTRY, deflated)
        .map_err(|e| failed(&e))?;
    serde_json::to_writer_pretty(&mut zip, &manifest).map_err(|e| failed(&e))?;
    let file = zip.finish().map_err(|e| failed(&e))?;
    file.sync_all().map_err(|e| failed(&e))?;
    Ok(PackageSummary {
        included: included.len(),
        missing: missing.len(),
    })
}

pub fn entry_name(storage_key: &str) -> String {
    format!("{ASSET_PREFIX}{storage_key}")
}

pub struct Package {
    archive: ZipArchive<File>,
}

impl Package {
    pub fn open(path: &Path) -> Result<Self, AppError> {
        let corrupt = |e: &dyn std::fmt::Display| {
            backup_error("O pacote de backup está corrompido ou incompleto.", e)
        };
        let file = File::open(path).map_err(|e| corrupt(&e))?;
        let mut archive = ZipArchive::new(file).map_err(|e| corrupt(&e))?;
        let manifest: Manifest = {
            let entry = archive.by_name(MANIFEST_ENTRY).map_err(|e| corrupt(&e))?;
            serde_json::from_reader(entry.take(1024 * 1024 * 16)).map_err(|e| corrupt(&e))?
        };
        if manifest.format != FORMAT {
            return Err(AppError::Backup(
                "O arquivo não é um pacote de backup do My Book Writer.".into(),
            ));
        }
        if manifest.format_version > FORMAT_VERSION {
            return Err(AppError::Backup(
                "Este backup foi criado por uma versão mais recente do aplicativo. Atualize o My Book Writer para restaurá-lo."
                    .into(),
            ));
        }
        Ok(Self { archive })
    }

    /// Extrai o banco; a leitura completa também confere o CRC do ZIP.
    pub fn extract_database(&mut self, target: &Path) -> Result<u64, AppError> {
        let corrupt = |e: &dyn std::fmt::Display| {
            backup_error("O banco de dados dentro do backup está corrompido.", e)
        };
        let mut entry = self
            .archive
            .by_name(DATABASE_ENTRY)
            .map_err(|e| corrupt(&e))?;
        let mut out = File::create(target).map_err(|e| corrupt(&e))?;
        let size = io::copy(&mut entry, &mut out).map_err(|e| corrupt(&e))?;
        out.sync_all().map_err(|e| corrupt(&e))?;
        Ok(size)
    }

    /// Lê uma imagem do pacote limitada ao tamanho registrado no banco.
    pub fn read_asset(&mut self, asset: &StoredAsset) -> Result<Option<Vec<u8>>, AppError> {
        let corrupt = |e: &dyn std::fmt::Display| {
            backup_error("Uma imagem dentro do backup está corrompida.", e)
        };
        let mut entry = match self.archive.by_name(&entry_name(&asset.storage_key)) {
            Ok(entry) => entry,
            Err(zip::result::ZipError::FileNotFound) => return Ok(None),
            Err(e) => return Err(corrupt(&e)),
        };
        let limit = u64::try_from(asset.byte_size).unwrap_or(0) + 1;
        let mut bytes = Vec::new();
        (&mut entry)
            .take(limit)
            .read_to_end(&mut bytes)
            .map_err(|e| corrupt(&e))?;
        Ok(Some(bytes))
    }
}

/// Reabre o pacote recém-gravado e confere manifesto e banco antes de publicá-lo.
pub fn verify(path: &Path) -> Result<(), AppError> {
    let mut package = Package::open(path)?;
    let mut entry = package
        .archive
        .by_name(DATABASE_ENTRY)
        .map_err(|e| backup_error("O pacote gerado não pôde ser conferido.", e))?;
    io::copy(&mut entry, &mut io::sink())
        .map_err(|e| backup_error("O pacote gerado não pôde ser conferido.", e))?;
    Ok(())
}

pub fn remove_if_exists(path: &Path) -> Result<(), AppError> {
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(backup_error(
            "Não foi possível remover um arquivo temporário.",
            e,
        )),
    }
}
