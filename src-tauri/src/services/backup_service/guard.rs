//! Impede duas operações de backup/restauração simultâneas no mesmo armazenamento.

use crate::error::AppError;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

fn active() -> &'static Mutex<HashSet<PathBuf>> {
    static ACTIVE: OnceLock<Mutex<HashSet<PathBuf>>> = OnceLock::new();
    ACTIVE.get_or_init(|| Mutex::new(HashSet::new()))
}

pub struct OperationGuard {
    key: PathBuf,
}

impl OperationGuard {
    pub fn acquire(storage_dir: &Path) -> Result<Self, AppError> {
        let key = storage_dir.to_path_buf();
        let mut set = active()
            .lock()
            .map_err(|_| AppError::Backup("Estado interno de backup indisponível.".into()))?;
        if !set.insert(key.clone()) {
            return Err(AppError::Backup(
                "Já existe um backup ou restauração em andamento. Aguarde a conclusão.".into(),
            ));
        }
        Ok(Self { key })
    }
}

impl Drop for OperationGuard {
    fn drop(&mut self) {
        // Mutex envenenado só ocorre após pânico; ainda assim liberamos a chave.
        let mut set = match active().lock() {
            Ok(set) => set,
            Err(poisoned) => poisoned.into_inner(),
        };
        set.remove(&self.key);
    }
}
