use super::validation::invalid;
use crate::error::AppError;
use crate::services::asset_media;

pub(super) struct PreparedImage {
    pub bytes: Vec<u8>,
    pub width: u32,
    pub height: u32,
    pub orientation: u8,
    pub mime: &'static str,
    pub extension: &'static str,
    pub hash: String,
    pub thumbnail_png: Vec<u8>,
}

pub(super) fn prepare(data: &str) -> Result<PreparedImage, AppError> {
    // Mantém contrato estrito da galeria (PNG/JPEG/WebP até 10 MB).
    if !data.contains(',') {
        return Err(invalid("Escolha uma imagem PNG, JPEG ou WebP válida"));
    }
    let prepared = asset_media::validate_and_prepare(data, asset_media::MAX_GALLERY_BYTES, false)?;
    Ok(PreparedImage {
        bytes: prepared.bytes,
        width: prepared.width_px,
        height: prepared.height_px,
        orientation: prepared.orientation,
        mime: prepared.mime_type,
        extension: prepared.extension,
        hash: prepared.sha256,
        thumbnail_png: prepared.thumbnail_png,
    })
}

pub(super) fn data_url(bytes: &[u8]) -> Result<String, AppError> {
    asset_media::detect_mime_data_url(bytes, false)
}
