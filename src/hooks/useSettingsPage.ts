"use client";

import { useCallback, useEffect, useState } from "react";
import {
  exportDatabaseBackup,
  importDatabaseBackup,
} from "@/lib/api/database";
import { useEditorPreferences } from "@/hooks/useEditorPreferences";
import { statsResource } from "@/lib/data/appResources";
import { useResource } from "@/hooks/useResource";
import type {
  BackupExportResult,
  BackupImportResult,
} from "@/types/settings";
import type { SettingsTab } from "@/components/settings/types";

function formatErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === "string" && err.trim().length > 0) return err;
  if (err instanceof Error && err.message.trim().length > 0) return err.message;
  return fallback;
}

function formatExportMessage(result: BackupExportResult): string {
  const base = `Backup exportado com sucesso para: ${result.destination_path} (${result.assets_count} imagem(ns) incluída(s)).`;
  if (result.missing_assets > 0) {
    return `${base} Atenção: ${result.missing_assets} imagem(ns) registrada(s) não foram encontradas ou estavam corrompidas no disco.`;
  }
  return base;
}

function formatRestoreMessage(result: BackupImportResult): string {
  const base = `Backup restaurado com sucesso! (${result.books_count} livros, ${result.chapters_count} capítulos e ${result.assets_restored} imagem(ns) restaurada(s)).`;
  if (result.missing_assets > 0) {
    return `${base} Atenção: ${result.missing_assets} imagem(ns) referenciada(s) não estavam presentes no pacote nem no disco.`;
  }
  return base;
}

export function useSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("backup");
  const stats = useResource(statsResource);
  const loadStats = stats.refresh;
  // Chapter/version mutations can happen outside the main workspace.
  useEffect(() => { void loadStats(); }, [loadStats]);
  const [isExporting, setIsExporting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const editorPrefs = useEditorPreferences();

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    setFeedback(null);
    try {
      const result = await exportDatabaseBackup();
      if (result) {
        setFeedback({
          type: "success",
          message: formatExportMessage(result),
        });
        await loadStats();
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: formatErrorMessage(err, "Falha ao exportar backup."),
      });
    } finally {
      setIsExporting(false);
    }
  }, [loadStats]);

  const handleConfirmRestore = useCallback(async () => {
    setIsRestoring(true);
    setFeedback(null);
    try {
      const result = await importDatabaseBackup();
      if (result) {
        setFeedback({
          type: "success",
          message: formatRestoreMessage(result),
        });
        setIsRestoreModalOpen(false);
        await loadStats();
      } else {
        setIsRestoreModalOpen(false);
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: formatErrorMessage(err, "Falha ao restaurar backup."),
      });
      setIsRestoreModalOpen(false);
    } finally {
      setIsRestoring(false);
    }
  }, [loadStats]);

  return {
    activeTab,
    setActiveTab,
    stats: stats.data ?? null,
    isLoadingStats: stats.isLoading,
    statsError: stats.error,
    retryStats: loadStats,
    isExporting,
    isRestoring,
    isRestoreModalOpen,
    setIsRestoreModalOpen,
    feedback,
    handleExport,
    handleConfirmRestore,
    ...editorPrefs,
  };
}

