import { useState } from "react";
import { useCodexTemplates } from "@/hooks/useCodex";
import { deleteCodexTemplate } from "@/lib/api/codex";
import { codexKinds, codexLabels } from "@/utils/codexHub";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CodexCreateDialog } from "./CodexCreateDialog";
import { ModelPreview } from "./ModelPreview";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexModels({ hub }: { hub: CodexHub }) {
  const { templates, error, isLoading } = useCodexTemplates(hub.profileId);
  const [id, select] = useState("");
  const [action, setAction] = useState<"create" | "remove" | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const model = templates.find(t => t.id === id) ?? templates.find(t => t.kind === "character") ?? templates[0];
  const close = () => { setAction(null); setFailure(""); };
  async function remove() {
    setBusy(true);
    try { await deleteCodexTemplate(model.profile_id, model.id); close(); }
    catch (err) { setFailure(err instanceof Error ? err.message : "Não foi possível remover o modelo."); }
    finally { setBusy(false); }
  }
  if (error) return <p role="alert">{error}</p>;
  if (!model) return <p>{isLoading ? "Carregando modelos…" : "Nenhum modelo disponível."}</p>;
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-6">
        {codexKinds.map(kind => (
          <section key={kind}>
            <h2 className="mb-2 font-display text-xl">{codexLabels[kind].plural}</h2>
            {templates.filter(t => t.kind === kind).map(t => (
              <button key={t.id} type="button" aria-pressed={model.id === t.id} onClick={() => select(t.id)}
                className="flex w-full items-center justify-between gap-4 border-b border-border px-2 py-3 text-left text-sm hover:bg-surface-hover aria-pressed:bg-primary-soft">
                <span className="break-words">{t.name}</span>
                <span className="text-xs text-muted">{t.preset_key ? "Inicial" : "Personalizado"}</span>
              </button>
            ))}
          </section>
        ))}
      </div>
      <section className="min-w-0 space-y-4">
        <ModelPreview model={model} />
        {hub.canCreate && <div className="flex flex-wrap gap-2">
          <Button onClick={() => setAction("create")}>Usar modelo</Button>
          {!model.preset_key && <Button variant="outline" onClick={() => setAction("remove")}>Remover modelo</Button>}
        </div>}
      </section>
      {action === "create" && hub.canCreate && hub.scope && (
        <CodexCreateDialog scope={hub.scope} kind={model.kind} modelId={model.id} types={hub.types}
          contextName={hub.context?.name ?? ""} onClose={close} onCreated={hub.created} />
      )}
      {action === "remove" && <Modal isOpen title="Remover modelo?" onClose={busy ? () => {} : close}>
        <p>As fichas já criadas com “{model.name}” serão preservadas.</p>
        {failure && <p role="alert">{failure}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={close}>Cancelar</Button>
          <Button variant="danger" isLoading={busy} onClick={() => void remove()}>Remover modelo</Button>
        </div>
      </Modal>}
    </div>
  );
}
