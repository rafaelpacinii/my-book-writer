import { useRef, useState } from "react";
import { useCodexTemplates } from "@/hooks/useCodex";
import { createCodexEntity } from "@/lib/api/codex";
import type { CodexEntityType, CodexFilterKind, CodexKind, CodexScopeInput } from "@/types/codex";

function initialTypeId(initialKind: CodexFilterKind, types: CodexEntityType[]): string {
  if (initialKind === "all") return types[0]?.id ?? "";
  return types.find((t) => t.id === initialKind || t.slug === initialKind)?.id ?? types[0]?.id ?? "";
}

export function useCodexCreate(
  scope: CodexScopeInput,
  initialKind: CodexFilterKind,
  types: CodexEntityType[],
  onCreated: (id: string, name: string) => void,
  modelId = "",
) {
  const [typeId, setTypeId] = useState(() => initialTypeId(initialKind, types));
  const selectedType = types.find((item) => item.id === typeId)
    ?? types.find((item) => item.slug === initialKind)
    ?? types[0];
  const family: CodexKind = selectedType?.family ?? (initialKind === "location" || initialKind === "lore" ? initialKind : "character");
  const models = useCodexTemplates(scope.profile_id, family);
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState(modelId);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const template = models.templates.find((item) => item.id === chosen)
    ?? (selectedType?.default_template_id ? models.templates.find((item) => item.id === selectedType.default_template_id) : undefined)
    ?? models.templates.find((item) => item.preset_key)
    ?? models.templates[0];

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || !template || models.error) return;
    if (!name.trim() || [...name.trim()].length > 160) {
      setError("O nome deve conter entre 1 e 160 caracteres.");
      return;
    }
    locked.current = true;
    setBusy(true);
    setError(null);
    try {
      const sheet = await createCodexEntity({
        scope,
        kind: family,
        entity_type_id: selectedType?.id ?? null,
        name,
        template_id: template.id,
      });
      onCreated(sheet.entity.id, sheet.entity.name);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível criar a ficha. Tente novamente.");
    } finally { locked.current = false; setBusy(false); }
  }
  return {
    typeId: selectedType?.id ?? typeId, setTypeId: (next: string) => { setTypeId(next); setChosen(""); },
    selectedType, family, models, name, setName, template, setChosen, error, busy, submit, canClose: () => !locked.current,
  };
}
