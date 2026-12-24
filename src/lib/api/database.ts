import { publishDataChange } from "@/lib/data/changes";
import { invoke } from "@tauri-apps/api/core";
import type {
  BackupExportResult,
  BackupImportResult,
  DatabaseStats,
} from "@/types/settings";

function isTauriEnvironment(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

const MOCK_STORAGE_KEY = "my_book_writer_mock_db_stats";

function getMockStats(): DatabaseStats {
  if (typeof window === "undefined") {
    return {
      db_path: "/data/my_book_writer.db",
      file_size_bytes: 524288,
      books_count: 1,
      chapters_count: 5,
      versions_count: 2,
    };
  }
  const raw = localStorage.getItem(MOCK_STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  const initial: DatabaseStats = {
    db_path: "/home/user/.local/share/my-book-writer/my_book_writer.db",
    file_size_bytes: 1048576,
    books_count: 2,
    chapters_count: 12,
    versions_count: 4,
  };
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export async function getDatabaseStats(): Promise<DatabaseStats> {
  if (!isTauriEnvironment()) {
    return getMockStats();
  }
  return invoke<DatabaseStats>("get_database_stats");
}

export async function exportDatabaseBackup(): Promise<BackupExportResult | null> {
  if (!isTauriEnvironment()) {
    return {
      destination_path: "/home/user/Downloads/my_book_writer_backup.mbwbackup",
      file_size_bytes: 1048576,
      assets_count: 2,
      missing_assets: 0,
    };
  }
  return invoke<BackupExportResult | null>("export_database_backup");
}

async function restoreDatabase(): Promise<BackupImportResult | null> {
  if (!isTauriEnvironment()) {
    return {
      books_count: 3,
      chapters_count: 15,
      assets_restored: 2,
      missing_assets: 0,
      emergency_backup_path: "/home/user/.local/share/my-book-writer/backups/pre-restore-mock.mbwbackup",
    };
  }
  return invoke<BackupImportResult | null>("import_database_backup");
}

export async function importDatabaseBackup(): Promise<BackupImportResult | null> {
  const result = await restoreDatabase();
  if (result) publishDataChange("restore");
  return result;
}
