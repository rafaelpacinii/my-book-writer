import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CategoryFieldList } from "@/components/codex/sheet/CategoryFieldList";
import { CategoryActions } from "@/components/codex/sheet/CategoryActions";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";

interface Props {
  editor: CodexStructureEditor;
  editing: boolean;
  onToggleEditing: () => void;
  scope: CodexScopeInput;
  entity: string;
  entities: CodexEntity[];
  panelId: string;
  tabId: string;
}

export function CategoryPanel({ editor, editing, scope, entity, entities, panelId, tabId }: Props) {
  const active = editor.active;
  if (!active) return null;
  return (
    <div id={panelId} role="tabpanel" aria-labelledby={tabId}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="min-w-0 break-words font-display text-2xl font-normal text-foreground">{active.name}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {editing && <CategoryActions editor={editor} />}
        </div>
      </div>
      <CategoryFieldList editor={editor} editing={editing} scope={scope} entity={entity} entities={entities} />
      {!editor.readOnly && editing && (
        <Button variant="outline" className="mt-5" disabled={editor.busy || editor.fieldCount >= 256}
          onClick={() => editor.open({ kind: "field", category: active.key })}>
          <Plus size={16} aria-hidden="true" />Novo campo
        </Button>
      )}
    </div>
  );
}
