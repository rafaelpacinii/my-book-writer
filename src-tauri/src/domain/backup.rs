use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabaseStats {
    pub db_path: String,
    pub file_size_bytes: u64,
    pub books_count: i64,
    pub chapters_count: i64,
    pub versions_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupExportResult {
    pub destination_path: String,
    pub file_size_bytes: u64,
    /// Imagens copiadas para o pacote com SHA-256 conferido.
    pub assets_count: i64,
    /// Imagens registradas no banco, mas ausentes ou corrompidas no disco.
    pub missing_assets: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupImportResult {
    pub books_count: i64,
    pub chapters_count: i64,
    /// Imagens extraídas do pacote e conferidas.
    pub assets_restored: i64,
    /// Imagens referenciadas pelo backup que não estão no pacote nem no disco.
    pub missing_assets: i64,
    /// Pacote completo com os dados anteriores à restauração.
    pub emergency_backup_path: String,
}
