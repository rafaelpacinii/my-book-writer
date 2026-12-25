import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { CodexDocumentVersion } from "@/types/codexDocument";

interface Props {
  version: CodexDocumentVersion;
  busy: boolean;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
}

export function CodexDocVersionActions({ version, busy, onRestore, onDelete }: Props) {
  const [confirmMode, setConfirmMode] = useState<"restore" | "delete" | null>(null);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={busy} onClick={() => setConfirmMode("restore")}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
          <RotateCcw size={13} aria-hidden="true" />Restaurar versão
        </button>
        <button type="button" disabled={busy} onClick={() => setConfirmMode("delete")}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50">
          <Trash2 size={13} aria-hidden="true" />Excluir
        </button>
      </div>

      <Modal isOpen={confirmMode === "restore"} onClose={() => setConfirmMode(null)} title={`Restaurar versão #${version.version_number}`}>
        <p className="text-sm text-muted">
          O texto atual deste documento será preservado em uma cópia de segurança antes de restaurar a Versão #{version.version_number}.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={() => setConfirmMode(null)}>Cancelar</Button>
          <Button isLoading={busy} onClick={() => { setConfirmMode(null); onRestore(version.id); }}>Confirmar restauração</Button>
        </div>
      </Modal>

      <Modal isOpen={confirmMode === "delete"} onClose={() => setConfirmMode(null)} title={`Excluir versão #${version.version_number}`}>
        <p className="text-sm text-muted">
          Esta cópia do histórico será removida. O texto atual do documento narrativo permanece intacto.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={() => setConfirmMode(null)}>Cancelar</Button>
          <Button variant="danger" isLoading={busy} onClick={() => { setConfirmMode(null); onDelete(version.id); }}>Sim, excluir versão</Button>
        </div>
      </Modal>
    </>
  );
}
