import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { deleteCodexEntityType } from "@/lib/api/codex";
import type { CodexEntityType } from "@/types/codex";

interface Props {
  profileId: string;
  target: CodexEntityType;
  usageCount: number;
  alternatives: CodexEntityType[];
  onClose: () => void;
  onDeleted: () => void;
}

export function CodexTypeDeleteDialog({ profileId, target, usageCount, alternatives, onClose, onDeleted }: Props) {
  const [remapTo, setRemapTo] = useState(alternatives[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteCodexEntityType({
        profile_id: profileId,
        id: target.id,
        remap_to_type_id: usageCount > 0 ? remapTo || null : null,
      });
      onDeleted();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível remover o tipo.");
    } finally { setBusy(false); }
  };

  return (
    <Modal isOpen onClose={busy ? () => {} : onClose} title={`Remover tipo “${target.name}”`}>
      <div className="flex flex-col gap-4">
        {usageCount > 0 ? (
          <>
            <p className="text-sm text-foreground">
              Existem <strong>{usageCount}</strong> {usageCount === 1 ? "ficha vinculada" : "fichas vinculadas"} a este tipo no perfil. Escolha para qual tipo elas serão remapeadas antes da exclusão:
            </p>
            <Select label="Remapear fichas para" value={remapTo} disabled={busy}
              onChange={(e) => setRemapTo(e.target.value)}>
              {alternatives.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </>
        ) : (
          <p className="text-sm text-muted">Nenhuma ficha usa este tipo neste perfil. Deseja removê-lo?</p>
        )}
        {error && <p role="alert" className="text-xs font-medium text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="button" variant="danger" onClick={() => void confirm()}
            isLoading={busy} loadingLabel="Removendo…" disabled={usageCount > 0 && !remapTo}>
            Remover tipo
          </Button>
        </div>
      </div>
    </Modal>
  );
}
