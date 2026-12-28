import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createUniverse } from "@/lib/api/universes";

interface Props {
  profileId: string;
  onClose: () => void;
  onCreated: (universeId: string) => void;
}

export function CodexCreateUniverseDialog({ profileId, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) { setError("O nome do universo é obrigatório."); return; }
    setBusy(true);
    setError(null);
    try {
      const created = await createUniverse({
        profile_id: profileId,
        name: name.trim(),
        description: description.trim() || undefined,
      });
      onCreated(created.id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível criar o universo.");
    } finally { setBusy(false); }
  };

  return (
    <Modal isOpen onClose={busy ? () => {} : onClose} title="Novo universo">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <p className="text-xs text-muted">Você pode criar um universo vazio e começar pelo Códice antes de escrever o primeiro livro.</p>
        <Input label="Nome do universo" value={name} disabled={busy} maxLength={160}
          onChange={(e) => setName(e.target.value)} error={error ?? undefined} />
        <Input label="Descrição (opcional)" value={description} disabled={busy} maxLength={400}
          onChange={(e) => setDescription(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" isLoading={busy} loadingLabel="Criando…">Criar universo</Button>
        </div>
      </form>
    </Modal>
  );
}
