import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { useCodexTypeForm } from "@/hooks/useCodexTypeForm";
import { codexIconChoices } from "@/components/codex/codexIcons";
import type { CodexEntityType, CodexKind } from "@/types/codex";

interface Props {
  profileId: string;
  editing?: CodexEntityType;
  onClose: () => void;
  onSaved: () => void;
}

export function CodexTypeDialog({ profileId, editing, onClose, onSaved }: Props) {
  const form = useCodexTypeForm(profileId, editing, onSaved);

  return (
    <Modal isOpen onClose={form.busy ? () => {} : onClose} title={editing ? "Editar tipo de ficha" : "Novo tipo de ficha"}>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-4">
        <Input label="Nome (singular)" value={form.name} disabled={form.busy} maxLength={80}
          onChange={(e) => form.setName(e.target.value)} error={form.error ?? undefined} />
        <Input label="Nome (plural)" value={form.plural} disabled={form.busy} maxLength={80}
          onChange={(e) => form.setPlural(e.target.value)} />
        {!editing && (
          <Select label="Família base" value={form.family} disabled={form.busy}
            onChange={(e) => form.setFamily(e.target.value as CodexKind)}>
            <option value="character">Personagem (compatível com POV)</option>
            <option value="location">Lugar (compatível com cenários)</option>
            <option value="lore">Conceito / Enciclopédia</option>
          </Select>
        )}
        <Select label="Modelo padrão" value={form.model} disabled={form.busy} onChange={e => form.setModel(e.target.value)}>
          <option value="">Inicial da família</option>
          {form.templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
        <Select label="Ícone" value={form.icon} disabled={form.busy} onChange={(e) => form.setIcon(e.target.value)}>
          {codexIconChoices.map((key) => <option key={key} value={key}>{key}</option>)}
        </Select>
        <Checkbox label="Pode ser ponto de vista (POV)" checked={form.canBePov} onChange={(e) => form.setCanBePov(e.target.checked)} />
        <Checkbox label="Pode ser usado como local de cena" checked={form.canBeLoc} onChange={(e) => form.setCanBeLoc(e.target.checked)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={form.busy}>Cancelar</Button>
          <Button type="submit" isLoading={form.busy} loadingLabel="Salvando…">Salvar tipo</Button>
        </div>
      </form>
    </Modal>
  );
}
