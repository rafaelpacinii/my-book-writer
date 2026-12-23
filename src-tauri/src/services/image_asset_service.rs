use crate::domain::image_asset::{ImageAsset, ImportImageInput};
use crate::error::AppError;
use crate::repositories::image_asset_repository::ImageAssetRepository;
use sha2::{Digest, Sha256};
use sqlx::SqlitePool;
use std::fs;
use std::path::{Component, Path, PathBuf};
use uuid::Uuid;

pub struct ImageAssetService<'a> {
    pool: &'a SqlitePool,
    storage_dir: &'a Path,
}

impl<'a> ImageAssetService<'a> {
    pub fn new(pool: &'a SqlitePool, storage_dir: &'a Path) -> Self {
        Self { pool, storage_dir }
    }

    /// Importa uma nova imagem, calcula o SHA-256, salva fisicamente em disco e persiste os metadados
    pub async fn import_image(&self, input: ImportImageInput) -> Result<ImageAsset, AppError> {
        if input.width_px <= 0 || input.height_px <= 0 {
            return Err(AppError::Validation(
                "As dimensões da imagem devem ser maiores que zero".into(),
            ));
        }

        validate_book_id(&input.book_id)?;
        let extension = resolve_image_extension(&input.original_filename, &input.mime_type)?;

        // Decodifica os bytes da imagem
        let raw_base64 = if let Some(pos) = input.data_base64.find(',') {
            &input.data_base64[pos + 1..]
        } else {
            &input.data_base64
        };

        // Decodificação Base64 manual simples e segura
        let bytes = Self::decode_base64(raw_base64)?;
        let byte_size = bytes.len() as i64;
        if byte_size == 0 {
            return Err(AppError::Validation(
                "O arquivo de imagem está vazio".into(),
            ));
        }

        // Limite máximo de segurança: 25 MB por imagem
        if byte_size > 25 * 1024 * 1024 {
            return Err(AppError::Validation(
                "A imagem excede o tamanho máximo permitido de 25 MB".into(),
            ));
        }

        // Calcula o hash SHA-256 do arquivo binário
        let mut hasher = Sha256::new();
        hasher.update(&bytes);
        let hash_result = hasher.finalize();
        let sha256 = hash_result
            .iter()
            .map(|byte| format!("{:02x}", byte))
            .collect::<String>();

        // Identificador único da imagem
        let asset_id = Uuid::now_v7().to_string();

        // Cria a chave relativa segura: "images/<book_id>/<asset_id>.<ext>"
        let storage_key = format!("images/{}/{}.{}", input.book_id, asset_id, extension);

        // Caminho físico no sistema de arquivos gerenciado
        let target_path = self.get_absolute_path(&storage_key)?;
        if let Some(parent) = target_path.parent() {
            fs::create_dir_all(parent).map_err(|e| {
                eprintln!("ImageAsset: failed to create directory: {e}");
                AppError::Validation("Não foi possível preparar a pasta de imagens.".into())
            })?;
        }

        // Escreve os bytes da imagem em disco
        fs::write(&target_path, &bytes).map_err(|e| {
            eprintln!("ImageAsset: failed to write image file: {e}");
            AppError::Validation("Não foi possível salvar a imagem em disco.".into())
        })?;

        // Salva os metadados no SQLite; remove o arquivo se a persistência falhar
        let repo = ImageAssetRepository::new(self.pool);
        match repo
            .create(
                &asset_id,
                &input.book_id,
                &input.original_filename,
                &storage_key,
                &input.mime_type,
                input.width_px,
                input.height_px,
                byte_size,
                &sha256,
            )
            .await
        {
            Ok(asset) => Ok(asset),
            Err(error) => {
                if let Err(remove_error) = fs::remove_file(&target_path) {
                    eprintln!("ImageAsset: failed to clean up orphaned file: {remove_error}");
                }
                Err(error)
            }
        }
    }

    pub async fn list_images(&self, book_id: &str) -> Result<Vec<ImageAsset>, AppError> {
        let repo = ImageAssetRepository::new(self.pool);
        repo.list_by_book(book_id).await
    }

    pub async fn set_card_image(
        &self,
        book_id: &str,
        asset_id: Option<&str>,
    ) -> Result<(), AppError> {
        let repo = ImageAssetRepository::new(self.pool);
        repo.set_book_card_image(book_id, asset_id).await
    }

    /// Retorna o caminho absoluto do arquivo dentro de `storage_dir/images/`, bloqueando traversal.
    pub fn get_absolute_path(&self, storage_key: &str) -> Result<PathBuf, AppError> {
        let relative = validate_storage_key(storage_key)?;
        Ok(self.storage_dir.join(relative))
    }

    /// Lê os bytes da imagem do disco e retorna como data URL Base64 para exibição segura
    pub async fn read_image_data_url(&self, storage_key: &str) -> Result<String, AppError> {
        let path = self.get_absolute_path(storage_key)?;
        let bytes = fs::read(&path).map_err(|e| {
            eprintln!("ImageAsset: failed to read image {storage_key}: {e}");
            AppError::Validation("Não foi possível ler a imagem solicitada.".into())
        })?;

        let mime = match path
            .extension()
            .and_then(|ext| ext.to_str())
            .map(|ext| ext.to_ascii_lowercase())
            .as_deref()
        {
            Some("jpg" | "jpeg") => "image/jpeg",
            Some("webp") => "image/webp",
            Some("gif") => "image/gif",
            _ => "image/png",
        };

        const B64_CHARS: &[u8] =
            b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        let mut out = String::with_capacity(bytes.len() * 4 / 3 + 32);
        out.push_str(&format!("data:{};base64,", mime));

        let mut chunks = bytes.chunks_exact(3);
        for chunk in chunks.by_ref() {
            let b0 = chunk[0];
            let b1 = chunk[1];
            let b2 = chunk[2];
            out.push(B64_CHARS[(b0 >> 2) as usize] as char);
            out.push(B64_CHARS[(((b0 & 0x03) << 4) | (b1 >> 4)) as usize] as char);
            out.push(B64_CHARS[(((b1 & 0x0f) << 2) | (b2 >> 6)) as usize] as char);
            out.push(B64_CHARS[(b2 & 0x3f) as usize] as char);
        }
        let rem = chunks.remainder();
        if rem.len() == 1 {
            let b0 = rem[0];
            out.push(B64_CHARS[(b0 >> 2) as usize] as char);
            out.push(B64_CHARS[((b0 & 0x03) << 4) as usize] as char);
            out.push('=');
            out.push('=');
        } else if rem.len() == 2 {
            let b0 = rem[0];
            let b1 = rem[1];
            out.push(B64_CHARS[(b0 >> 2) as usize] as char);
            out.push(B64_CHARS[(((b0 & 0x03) << 4) | (b1 >> 4)) as usize] as char);
            out.push(B64_CHARS[((b1 & 0x0f) << 2) as usize] as char);
            out.push('=');
        }

        Ok(out)
    }

    fn decode_base64(data: &str) -> Result<Vec<u8>, AppError> {
        const B64_CHARS: &[u8] =
            b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        let clean: Vec<u8> = data.bytes().filter(|b| !b.is_ascii_whitespace()).collect();
        let mut out = Vec::with_capacity(clean.len() * 3 / 4);
        let mut buf = 0u32;
        let mut bits = 0;

        for &b in &clean {
            if b == b'=' {
                break;
            }
            let val = B64_CHARS.iter().position(|&c| c == b).ok_or_else(|| {
                AppError::Validation("Caractere inválido no Base64 da imagem".into())
            })? as u32;
            buf = (buf << 6) | val;
            bits += 6;
            if bits >= 8 {
                bits -= 8;
                out.push((buf >> bits) as u8);
                buf &= (1 << bits) - 1;
            }
        }
        Ok(out)
    }
}

fn validate_book_id(book_id: &str) -> Result<(), AppError> {
    let valid = !book_id.is_empty()
        && book_id.len() <= 128
        && book_id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_');
    if valid {
        Ok(())
    } else {
        Err(AppError::Validation(
            "Identificador de livro inválido.".into(),
        ))
    }
}

fn resolve_image_extension(filename: &str, mime_type: &str) -> Result<&'static str, AppError> {
    let from_name = Path::new(filename)
        .extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.to_ascii_lowercase());
    match from_name.as_deref() {
        Some("png") => return Ok("png"),
        Some("jpg" | "jpeg") => return Ok("jpg"),
        Some("webp") => return Ok("webp"),
        Some("gif") => return Ok("gif"),
        _ => {}
    }
    match mime_type.trim().to_ascii_lowercase().as_str() {
        "image/png" => Ok("png"),
        "image/jpeg" | "image/jpg" => Ok("jpg"),
        "image/webp" => Ok("webp"),
        "image/gif" => Ok("gif"),
        _ => Err(AppError::Validation(
            "Formato de imagem não suportado. Use PNG, JPEG, WebP ou GIF.".into(),
        )),
    }
}

/// Aceita somente chaves relativas sob `images/` com extensão de imagem suportada.
fn validate_storage_key(storage_key: &str) -> Result<PathBuf, AppError> {
    let path = Path::new(storage_key);
    let safe_path = storage_key.starts_with("images/")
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
        eprintln!("ImageAsset: unsafe storage key rejected: {storage_key}");
        Err(AppError::Validation(
            "Chave de imagem inválida ou fora do diretório permitido.".into(),
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::SqlitePoolOptions;
    use tempfile::tempdir;

    #[test]
    fn rejects_path_traversal_and_non_image_keys() {
        for bad in [
            "../my_book_writer.db",
            "images/../../etc/passwd",
            "/etc/passwd",
            "images\\book\\a.png",
            "C:/images/a.png",
            "images/book/secret.sqlite",
            "backups/pre-restore.mbwbackup",
            "",
        ] {
            assert!(validate_storage_key(bad).is_err(), "should reject {bad}");
        }
        assert!(validate_storage_key("images/book-1/asset-1.png").is_ok());
        assert!(validate_storage_key("images/codex/asset-1.webp").is_ok());
    }

    #[test]
    fn rejects_invalid_book_id_and_extensions() {
        assert!(validate_book_id("../evil").is_err());
        assert!(validate_book_id("book/1").is_err());
        assert!(validate_book_id("").is_err());
        assert!(validate_book_id("book-019213bc_1").is_ok());

        assert_eq!(
            resolve_image_extension("capa.PNG", "image/png").unwrap(),
            "png"
        );
        assert_eq!(
            resolve_image_extension("sem-ext", "image/webp").unwrap(),
            "webp"
        );
        assert!(resolve_image_extension("script.html", "text/html").is_err());
    }

    #[test]
    fn read_image_data_url_blocks_outside_files_and_reads_valid_image() {
        tauri::async_runtime::block_on(async {
            let dir = tempdir().unwrap();
            let pool = SqlitePoolOptions::new()
                .connect("sqlite::memory:")
                .await
                .unwrap();
            let service = ImageAssetService::new(&pool, dir.path());

            // Arquivo fora de images/ não pode ser lido
            fs::write(dir.path().join("my_book_writer.db"), b"secret").unwrap();
            assert!(service
                .read_image_data_url("my_book_writer.db")
                .await
                .is_err());
            assert!(service
                .read_image_data_url("images/../my_book_writer.db")
                .await
                .is_err());

            // Imagem válida sob images/ é lida normalmente
            let rel = "images/book-1/cover.png";
            let full = dir.path().join(rel);
            fs::create_dir_all(full.parent().unwrap()).unwrap();
            fs::write(&full, b"\x89PNG").unwrap();
            let url = service.read_image_data_url(rel).await.unwrap();
            assert!(url.starts_with("data:image/png;base64,"));
        });
    }

    #[test]
    fn desktop_security_config_enforces_csp_and_least_privilege() {
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../../tauri.conf.json")).unwrap();
        let csp = conf["app"]["security"]["csp"]
            .as_str()
            .expect("app.security.csp must be a non-null string");
        assert!(csp.contains("default-src 'self'"));
        assert!(csp.contains("script-src 'self'"));
        assert!(!csp.contains("script-src 'self' 'unsafe-inline'"));
        assert!(!csp.contains("'unsafe-eval'"));
        assert!(csp.contains("object-src 'none'"));

        let cap: serde_json::Value =
            serde_json::from_str(include_str!("../../capabilities/default.json")).unwrap();
        let perms: Vec<&str> = cap["permissions"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|v| v.as_str())
            .collect();
        assert!(!perms.contains(&"sql:default"));
        assert!(!perms.contains(&"opener:default"));
    }
}
