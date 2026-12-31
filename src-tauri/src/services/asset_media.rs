//! Pipeline compartilhado de validação, orientação EXIF, hash e miniaturas (C05).
//!
//! Todos os limites de tamanho, dimensões e memória são verificados antes de
//! decodificar a imagem. Os bytes originais nunca são reencodados ou alterados.

use crate::error::AppError;
use base64::{engine::general_purpose::STANDARD, Engine};
use image::metadata::Orientation;
use image::{DynamicImage, GenericImageView, ImageDecoder, ImageFormat, ImageReader, Limits};
use sha2::{Digest, Sha256};
use std::io::Cursor;
use std::path::{Component, Path, PathBuf};

pub const MAX_ASSET_BYTES: usize = 25 * 1024 * 1024;
pub const MAX_GALLERY_BYTES: usize = 10 * 1024 * 1024;
pub const MAX_IMAGE_DIMENSION: u32 = 8192;
pub const MAX_DECODE_ALLOC_BYTES: u64 = 128 * 1024 * 1024;
pub const THUMBNAIL_MAX_EDGE: u32 = 480;

pub struct PreparedAsset {
    pub bytes: Vec<u8>,
    pub width_px: u32,
    pub height_px: u32,
    pub orientation: u8,
    pub mime_type: &'static str,
    pub extension: &'static str,
    pub sha256: String,
    pub thumbnail_png: Vec<u8>,
}

/// Valida o Base64/data URL, os magic bytes, as dimensões e a memória antes de
/// decodificar, aplicando orientação EXIF apenas para metadados dimensionais e
/// miniatura descartável (preservando `bytes` originais intactos).
pub fn validate_and_prepare(
    data_base64: &str,
    max_bytes: usize,
    allow_gif: bool,
) -> Result<PreparedAsset, AppError> {
    let max_encoded = max_bytes.saturating_mul(4) / 3 + 1024;
    if data_base64.len() > max_encoded {
        return Err(size_limit_error(max_bytes));
    }

    let raw = strip_data_url(data_base64)?;
    let clean: Vec<u8> = raw.bytes().filter(|b| !b.is_ascii_whitespace()).collect();
    if clean.is_empty() {
        return Err(AppError::Validation(
            "O arquivo de imagem está vazio".into(),
        ));
    }

    let bytes = STANDARD
        .decode(&clean)
        .map_err(|_| AppError::Validation("A imagem está inválida".into()))?;
    if bytes.is_empty() {
        return Err(AppError::Validation(
            "O arquivo de imagem está vazio".into(),
        ));
    }
    if bytes.len() > max_bytes {
        return Err(size_limit_error(max_bytes));
    }

    let format = image::guess_format(&bytes)
        .map_err(|_| AppError::Validation("A imagem está inválida".into()))?;
    let (mime_type, extension) = resolve_format(format, allow_gif)?;

    let mut reader = ImageReader::with_format(Cursor::new(&bytes), format);
    let mut limits = Limits::default();
    limits.max_image_width = Some(MAX_IMAGE_DIMENSION);
    limits.max_image_height = Some(MAX_IMAGE_DIMENSION);
    limits.max_alloc = Some(MAX_DECODE_ALLOC_BYTES);
    reader.limits(limits);

    let mut decoder = reader.into_decoder().map_err(|_| {
        AppError::Validation(
            "A imagem está inválida ou ultrapassa os limites de dimensões e memória".into(),
        )
    })?;
    let orientation = decoder.orientation().unwrap_or(Orientation::NoTransforms);
    let orientation_exif = orientation.to_exif().clamp(1, 8);

    let mut decoded = DynamicImage::from_decoder(decoder).map_err(|_| {
        AppError::Validation(format!(
            "A imagem está inválida ou ultrapassa {MAX_IMAGE_DIMENSION} pixels"
        ))
    })?;
    decoded.apply_orientation(orientation);
    let (width_px, height_px) = decoded.dimensions();
    if width_px == 0 || height_px == 0 {
        return Err(AppError::Validation(
            "As dimensões da imagem devem ser maiores que zero".into(),
        ));
    }

    let thumbnail_png = encode_thumbnail_png(&decoded)?;
    let sha256 = sha256_hex(&bytes);

    Ok(PreparedAsset {
        bytes,
        width_px,
        height_px,
        orientation: orientation_exif,
        mime_type,
        extension,
        sha256,
        thumbnail_png,
    })
}

/// Regenera a miniatura PNG orientada a partir dos bytes originais gerenciados.
pub fn render_thumbnail_png(original_bytes: &[u8]) -> Result<Vec<u8>, AppError> {
    let format = image::guess_format(original_bytes)
        .map_err(|_| AppError::Validation("A imagem salva está inválida".into()))?;
    let mut reader = ImageReader::with_format(Cursor::new(original_bytes), format);
    let mut limits = Limits::default();
    limits.max_image_width = Some(MAX_IMAGE_DIMENSION);
    limits.max_image_height = Some(MAX_IMAGE_DIMENSION);
    limits.max_alloc = Some(MAX_DECODE_ALLOC_BYTES);
    reader.limits(limits);
    let mut decoder = reader
        .into_decoder()
        .map_err(|_| AppError::Validation("Não foi possível preparar a miniatura".into()))?;
    let orientation = decoder.orientation().unwrap_or(Orientation::NoTransforms);
    let mut decoded = DynamicImage::from_decoder(decoder)
        .map_err(|_| AppError::Validation("Não foi possível gerar a miniatura".into()))?;
    decoded.apply_orientation(orientation);
    encode_thumbnail_png(&decoded)
}

fn encode_thumbnail_png(decoded: &DynamicImage) -> Result<Vec<u8>, AppError> {
    let thumb = if decoded.width() > THUMBNAIL_MAX_EDGE || decoded.height() > THUMBNAIL_MAX_EDGE {
        decoded.thumbnail(THUMBNAIL_MAX_EDGE, THUMBNAIL_MAX_EDGE)
    } else {
        decoded.clone()
    };
    let mut out = Cursor::new(Vec::new());
    thumb
        .write_to(&mut out, ImageFormat::Png)
        .map_err(|_| AppError::Validation("Não foi possível codificar a miniatura".into()))?;
    Ok(out.into_inner())
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}

pub fn encode_data_url(bytes: &[u8], mime: &str) -> String {
    format!("data:{mime};base64,{}", STANDARD.encode(bytes))
}

pub fn detect_mime_data_url(bytes: &[u8], allow_gif: bool) -> Result<String, AppError> {
    let format = image::guess_format(bytes)
        .map_err(|_| AppError::Validation("A imagem salva está inválida".into()))?;
    let (mime, _) = resolve_format(format, allow_gif)?;
    Ok(encode_data_url(bytes, mime))
}

pub fn validate_safe_id(value: &str, label: &str) -> Result<(), AppError> {
    let valid = !value.is_empty()
        && value.len() <= 128
        && value
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_');
    if valid {
        Ok(())
    } else {
        Err(AppError::Validation(format!("{label} inválido.")))
    }
}

/// Aceita somente chaves relativas sob `images/` com extensão suportada.
pub fn validate_images_key(storage_key: &str) -> Result<PathBuf, AppError> {
    validate_prefixed_image_key(storage_key, "images/")
}

/// Aceita somente chaves relativas sob `staging/assets/` com extensão suportada.
pub fn validate_staging_key(storage_key: &str) -> Result<PathBuf, AppError> {
    validate_prefixed_image_key(storage_key, "staging/assets/")
}

/// Aceita chaves relativas gerenciadas de ativo ativo (`images/`) ou staging (`staging/assets/`).
pub fn validate_managed_key(storage_key: &str) -> Result<PathBuf, AppError> {
    if storage_key.starts_with("staging/assets/") {
        validate_staging_key(storage_key)
    } else {
        validate_images_key(storage_key)
    }
}

/// Caminho da miniatura descartável, isolada por perfil fora de `images/`.
pub fn thumbnail_path(
    storage_dir: &Path,
    profile_id: &str,
    asset_id: &str,
) -> Result<PathBuf, AppError> {
    validate_safe_id(profile_id, "Identificador de perfil")?;
    validate_safe_id(asset_id, "Identificador de ativo")?;
    Ok(storage_dir
        .join("cache")
        .join("thumbnails")
        .join(profile_id)
        .join(format!("{asset_id}.png")))
}

fn validate_prefixed_image_key(storage_key: &str, prefix: &str) -> Result<PathBuf, AppError> {
    let path = Path::new(storage_key);
    let safe_path = storage_key.starts_with(prefix)
        && !storage_key.contains('\\')
        && !storage_key.contains(':')
        && path.components().all(|c| matches!(c, Component::Normal(_)));
    let safe_ext = matches!(
        path.extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.to_ascii_lowercase())
            .as_deref(),
        Some("png" | "jpg" | "jpeg" | "webp" | "gif")
    );
    if safe_path && safe_ext {
        Ok(path.to_path_buf())
    } else {
        eprintln!("AssetMedia: unsafe storage key rejected: {storage_key}");
        Err(AppError::Validation(
            "Chave de imagem inválida ou fora do diretório permitido.".into(),
        ))
    }
}

fn strip_data_url(data: &str) -> Result<&str, AppError> {
    if let Some((header, body)) = data.split_once(',') {
        if header.starts_with("data:image/") && header.ends_with(";base64") {
            return Ok(body);
        }
        return Err(AppError::Validation(
            "Escolha uma imagem PNG, JPEG ou WebP válida".into(),
        ));
    }
    Ok(data)
}

fn resolve_format(
    format: ImageFormat,
    allow_gif: bool,
) -> Result<(&'static str, &'static str), AppError> {
    match format {
        ImageFormat::Png => Ok(("image/png", "png")),
        ImageFormat::Jpeg => Ok(("image/jpeg", "jpg")),
        ImageFormat::WebP => Ok(("image/webp", "webp")),
        ImageFormat::Gif if allow_gif => Ok(("image/gif", "gif")),
        _ if allow_gif => Err(AppError::Validation(
            "Formato de imagem não suportado. Use PNG, JPEG, WebP ou GIF.".into(),
        )),
        _ => Err(AppError::Validation("Use imagens PNG, JPEG ou WebP".into())),
    }
}

fn size_limit_error(max_bytes: usize) -> AppError {
    let mb = max_bytes / (1024 * 1024);
    AppError::Validation(format!("Use imagens de até {mb} MB"))
}
