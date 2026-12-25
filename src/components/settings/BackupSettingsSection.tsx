import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DatabaseStatsCard } from "@/components/settings/DatabaseStatsCard";
import { BackupFeedbackBanner, type BackupFeedback } from "@/components/settings/BackupFeedbackBanner";
import type { DatabaseStats } from "@/types/settings";

interface Props {
  stats: DatabaseStats | null;
  isLoading: boolean;
  isExporting: boolean;
  onExport: () => void;
  onRequestRestore: () => void;
  feedback: BackupFeedback | null;
}

export function BackupSettingsSection(props: Props) {
  const { stats, isLoading, isExporting, onExport, onRequestRestore, feedback } = props;

  return (
    <div className="flex w-full flex-col gap-5">
      <DatabaseStatsCard stats={stats} isLoading={isLoading} />
      <BackupFeedbackBanner feedback={feedback} />

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">Backup dos seus livros</h3>
            <p className="text-xs text-muted">
              Exporte uma cópia completa de segurança ou restaure seus dados locais (com cópia de emergência automática).
            </p>
          </div>
          <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
            Banco local · este dispositivo
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={onExport} isLoading={isExporting} loadingLabel="Exportando backup…" className="flex items-center gap-2">
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isExporting ? "Exportando..." : "Exportar backup"}</span>
          </Button>
          <Button variant="outline" onClick={onRequestRestore} className="flex items-center gap-2">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Restaurar backup</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
