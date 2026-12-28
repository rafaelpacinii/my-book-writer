import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CodexTypeCard } from "@/components/codex/CodexTypeCard";
import { CodexTypeDialog } from "@/components/codex/CodexTypeDialog";
import { CodexTypeDeleteDialog } from "@/components/codex/CodexTypeDeleteDialog";
import { CodexModels } from "./CodexModels";
import type { CodexHub } from "@/hooks/useCodexHub";
import type { CodexEntityType } from "@/types/codex";

export function CodexTypesSection({ hub }: { hub: CodexHub }) {
  const [types, setTypes] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CodexEntityType | null>(null);
  const [deleting, setDeleting] = useState<CodexEntityType | null>(null);
  const countFor = (type: CodexEntityType) =>
    type.usage_count ?? 0;
  const saved = () => {
    setCreating(false);
    setEditing(null);
    setDeleting(null);
    void hub.typesRefresh();
    void hub.refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-6 border-b border-border text-sm">
        {["Modelos de ficha", "Tipos de ficha"].map((label, index) => (
          <button key={label} type="button" aria-pressed={types === Boolean(index)} onClick={() => setTypes(Boolean(index))}
            className="py-2 text-muted aria-pressed:border-b-2 aria-pressed:border-primary aria-pressed:text-primary">{label}</button>
        ))}
      </div>
      {!types ? <CodexModels hub={hub} /> : <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-foreground">Tipos de ficha</h2>
            <p className="text-xs text-muted">Os 11 tipos iniciais são preservados. Crie tipos personalizados com família e capacidades próprias.</p>
          </div>
          {hub.canCreate && hub.profileId && (
            <Button type="button" onClick={() => setCreating(true)}>
              <Plus size={15} aria-hidden="true" />Novo tipo
            </Button>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {hub.types.map((type) => (
            <CodexTypeCard key={type.id} type={type} readOnly={!hub.canCreate} count={countFor(type)}
              onEdit={setEditing} onDelete={setDeleting} />
          ))}
        </div>
      </>}
      {hub.canCreate && hub.profileId && (creating || editing) && (
        <CodexTypeDialog profileId={hub.profileId} editing={editing ?? undefined}
          onClose={() => { setCreating(false); setEditing(null); }} onSaved={saved} />
      )}
      {hub.profileId && deleting && (
        <CodexTypeDeleteDialog profileId={hub.profileId} target={deleting} usageCount={countFor(deleting)}
          alternatives={hub.types.filter((t) => t.id !== deleting.id)} onClose={() => setDeleting(null)} onDeleted={saved} />
      )}
    </div>
  );
}
