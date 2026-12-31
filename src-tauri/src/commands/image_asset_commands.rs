use crate::domain::image_asset::{
    AssetReference, AttachAssetReferenceInput, CleanupStagingResult, CommitAssetInput,
    DetachAssetReferenceInput, DetachAssetResult, ImageAsset, ImportImageInput,
    ReadAssetMediaInput, SharedAsset, StageAssetInput,
};
use crate::services::image_asset_service::ImageAssetService;
use crate::state::AppState;
use tauri::State;

/// Importa uma imagem para o livro (salva em disco e registra metadados)
#[tauri::command]
pub async fn import_image_asset(
    state: State<'_, AppState>,
    input: ImportImageInput,
) -> Result<ImageAsset, String> {
    let service = ImageAssetService::new(&state.db_pool, &state.storage_dir);
    service.import_image(input).await.map_err(|e| e.to_string())
}

/// Lista todas as imagens pertencentes a um livro
#[tauri::command]
pub async fn list_image_assets(
    state: State<'_, AppState>,
    book_id: String,
) -> Result<Vec<ImageAsset>, String> {
    let service = ImageAssetService::new(&state.db_pool, &state.storage_dir);
    service
        .list_images(&book_id)
        .await
        .map_err(|e| e.to_string())
}

/// Define a imagem de capa/card do livro (ou remove se asset_id for None)
#[tauri::command]
pub async fn set_book_card_image(
    state: State<'_, AppState>,
    book_id: String,
    asset_id: Option<String>,
) -> Result<(), String> {
    let service = ImageAssetService::new(&state.db_pool, &state.storage_dir);
    service
        .set_card_image(&book_id, asset_id.as_deref())
        .await
        .map_err(|e| e.to_string())
}

/// Retorna o caminho absoluto do arquivo no disco do computador
#[tauri::command]
pub async fn get_image_file_path(
    state: State<'_, AppState>,
    storage_key: String,
) -> Result<String, String> {
    let service = ImageAssetService::new(&state.db_pool, &state.storage_dir);
    let path = service
        .get_absolute_path(&storage_key)
        .map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

/// Lê os bytes da imagem do disco e retorna como data URL Base64 para exibição imediata
#[tauri::command]
pub async fn read_image_data_url(
    state: State<'_, AppState>,
    storage_key: String,
) -> Result<String, String> {
    let service = ImageAssetService::new(&state.db_pool, &state.storage_dir);
    service
        .read_image_data_url(&storage_key)
        .await
        .map_err(|e| e.to_string())
}

// --- Contrato C05 (Ativos compartilhados) ---

#[tauri::command]
pub async fn stage_shared_asset(
    state: State<'_, AppState>,
    input: StageAssetInput,
) -> Result<SharedAsset, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .stage_asset(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn commit_staged_asset(
    state: State<'_, AppState>,
    input: CommitAssetInput,
) -> Result<SharedAsset, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .commit_staged_asset(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn cancel_staged_asset(
    state: State<'_, AppState>,
    profile_id: String,
    asset_id: String,
) -> Result<bool, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .cancel_staged_asset(&profile_id, &asset_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn import_shared_asset(
    state: State<'_, AppState>,
    input: StageAssetInput,
    role: Option<String>,
) -> Result<SharedAsset, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .import_shared_asset(input, role)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_shared_asset(
    state: State<'_, AppState>,
    profile_id: String,
    asset_id: String,
) -> Result<Option<SharedAsset>, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .get_shared_asset(&profile_id, &asset_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_owner_assets(
    state: State<'_, AppState>,
    profile_id: String,
    owner_kind: String,
    owner_id: String,
) -> Result<Vec<SharedAsset>, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .list_owner_assets(&profile_id, &owner_kind, &owner_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn attach_asset_reference(
    state: State<'_, AppState>,
    input: AttachAssetReferenceInput,
) -> Result<AssetReference, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .attach_asset_reference(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn detach_asset_reference(
    state: State<'_, AppState>,
    input: DetachAssetReferenceInput,
) -> Result<DetachAssetResult, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .detach_asset_reference(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_asset_references(
    state: State<'_, AppState>,
    profile_id: String,
    asset_id: String,
) -> Result<Vec<AssetReference>, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .list_asset_references(&profile_id, &asset_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn read_asset_media(
    state: State<'_, AppState>,
    input: ReadAssetMediaInput,
) -> Result<String, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .read_asset_media(input)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn cleanup_orphaned_staging_assets(
    state: State<'_, AppState>,
    profile_id: Option<String>,
    max_age_secs: Option<i64>,
) -> Result<CleanupStagingResult, String> {
    ImageAssetService::new(&state.db_pool, &state.storage_dir)
        .cleanup_orphaned_staging(profile_id.as_deref(), max_age_secs.unwrap_or(86_400))
        .await
        .map_err(|e| e.to_string())
}
