import { useCodexTemplates } from "./useCodex";
import { useState } from "react";
import { createCodexEntityType, updateCodexEntityType } from "@/lib/api/codex";
import type { CodexEntityType, CodexKind } from "@/types/codex";

export function useCodexTypeForm(profileId: string, editing: CodexEntityType | undefined, onSaved: () => void) {
  const [name, setName] = useState(editing?.name ?? "");
  const [plural, setPlural] = useState(editing?.plural_name ?? "");
  const [family, setFamily] = useState<CodexKind>(editing?.family ?? "lore");
  const { templates } = useCodexTemplates(profileId, family);
  const [model, setModel] = useState(editing?.default_template_id ?? "");
  const [icon, setIcon] = useState(editing?.icon ?? "sparkles");
  const [canBePov, setCanBePov] = useState(Boolean(editing?.can_be_pov));
  const [canBeLoc, setCanBeLoc] = useState(Boolean(editing?.can_be_location));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !plural.trim()) { setError("Informe o nome e o plural do tipo."); return; }
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await updateCodexEntityType(profileId, editing.id, {
          name, plural_name: plural, icon, default_template_id: model, can_be_pov: canBePov, can_be_location: canBeLoc,
        });
      } else {
        await createCodexEntityType({
          profile_id: profileId, name, plural_name: plural, family, icon, default_template_id: model || null,
          can_be_pov: canBePov, can_be_location: canBeLoc,
        });
      }
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível salvar o tipo.");
    } finally { setBusy(false); }
  };

  return {
    name, setName, plural, setPlural, family, setFamily: (next: CodexKind) => { setFamily(next); setModel(""); },
    model, setModel, templates, icon, setIcon,
    canBePov, setCanBePov, canBeLoc, setCanBeLoc, error, busy, submit,
  };
}
