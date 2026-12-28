import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/shared/ErrorState";
import { useCodexCreate } from "@/hooks/useCodexCreate";
import type { CodexEntityType, CodexFilterKind, CodexScopeInput } from "@/types/codex";

interface Props {
  scope: CodexScopeInput;
  kind: CodexFilterKind;
  modelId?: string;
  types: CodexEntityType[];
  contextName: string;
  onClose: () => void;
  onCreated: (id: string, name: string) => void;
}

export function CodexCreateDialog({ scope, kind, types, modelId, contextName, onClose, onCreated }: Props) {
  const form = useCodexCreate(scope, kind, types, onCreated, modelId);
  const close = () => { if (form.canClose()) onClose(); };
  const title = form.selectedType ? `Criar ${form.selectedType.name.toLocaleLowerCase("pt-BR")}` : "Criar ficha";

  return (
    <Modal isOpen onClose={close} title={title}>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-5">
        <p className="break-words text-sm text-muted">Esta ficha pertence a <strong className="text-foreground">{contextName}</strong>.</p>
        {types.length > 0 && (
          <Select label="Tipo de ficha" value={form.typeId} disabled={form.busy}
            onChange={(event) => form.setTypeId(event.target.value)}>
            {types.map((type) => (
              <option key={type.id} value={type.id}>{type.name}{type.is_system ? "" : " · Personalizado"}</option>
            ))}
          </Select>
        )}
        <Input label="Nome da ficha" value={form.name} disabled={form.busy} required maxLength={160}
          onChange={(event) => form.setName(event.target.value)} error={form.error ?? undefined} />
        <Select label="Modelo de ficha" value={form.template?.id ?? ""}
          disabled={form.busy || form.models.isLoading || Boolean(form.models.error)}
          onChange={(event) => form.setChosen(event.target.value)}>
          {!form.template && <option value="">{form.models.isLoading ? "Carregando modelos…" : "Nenhum modelo disponível"}</option>}
          {form.models.templates.map((template) => (
            <option key={template.id} value={template.id}>{template.name}{template.preset_key ? " · Inicial" : ""}</option>
          ))}
        </Select>
        <p className="text-xs text-muted">O modelo prepara as categorias e os campos. Cada ficha começa com seu próprio conteúdo.</p>
        {form.models.error && <ErrorState message={form.models.error} onRetry={() => void form.models.refresh()} />}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" onClick={close} disabled={form.busy}>Cancelar</Button>
          <Button type="submit" isLoading={form.busy} loadingLabel="Criando ficha…"
            disabled={!form.template || form.models.isLoading || Boolean(form.models.error)}>Criar ficha</Button>
        </div>
      </form>
    </Modal>
  );
}
