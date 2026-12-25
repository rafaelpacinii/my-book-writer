import { Check, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldRow } from "@/components/codex/sheet/FieldRow";
import { FieldReadRow } from "@/components/codex/sheet/FieldReadRow";
import { CategoryActions } from "@/components/codex/sheet/CategoryActions";
import styles from "@/components/codex/sheet/dossier.module.css";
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

export function CategoryPanel({ editor, editing, onToggleEditing, scope, entity, entities, panelId, tabId }: Props) {
  const active = editor.active;
  if (!active) return null;
  return (
    <div id={panelId} role="tabpanel" aria-labelledby={tabId}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="min-w-0 break-words font-display text-2xl font-normal text-foreground">{active.name}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {!editor.readOnly && (
            <Button type="button" variant="outline" className="min-h-8 px-2.5 text-xs" onClick={onToggleEditing}>
              {editing ? <><Check size={14} aria-hidden="true" />Concluir edição</> : <><Pencil size={14} aria-hidden="true" />Editar campos</>}
            </Button>
          )}
          <CategoryActions editor={editor} />
        </div>
      </div>
      <div className={styles.fieldGrid}>
        {active.fields.map((field, index) => editing
          ? <FieldRow key={`${field.key}:${editor.revision}`} field={field} index={index} editor={editor} scope={scope} entity={entity} />
          : <FieldReadRow key={`${field.key}:${editor.revision}`} field={field} scope={scope} entityId={entity} entities={entities} />)}
        {!active.fields.length && <p className="py-6 text-sm text-muted">Esta categoria ainda não possui campos.</p>}
      </div>
      {!editor.readOnly && (editing || !active.fields.length) && (
        <Button variant="outline" className="mt-5" disabled={editor.busy || editor.fieldCount >= 256}
          onClick={() => editor.open({ kind: "field", category: active.key })}>
          <Plus size={16} aria-hidden="true" />Novo campo
        </Button>
      )}
    </div>
  );
}
