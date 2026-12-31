import { useMemo } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { useSortableListDnd } from "@/hooks/drag/useSortableListDnd";
import { SortableFieldItem } from "@/components/codex/sheet/SortableFieldItem";
import { FieldReadRow } from "@/components/codex/sheet/FieldReadRow";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  editor: CodexStructureEditor;
  editing: boolean;
  scope: CodexScopeInput;
  entity: string;
  entities: CodexEntity[];
}

export function CategoryFieldList({ editor, editing, scope, entity, entities }: Props) {
  const active = editor.active;
  const keyed = useMemo(() => (active?.fields ?? []).map((f) => ({ ...f, id: f.key })), [active]);
  const dnd = useSortableListDnd(keyed, async (from, to) => active ? editor.reorderFields(active.key, from, to) : false);
  if (!active) return null;

  if (editing && !editor.readOnly) {
    return (
      <DragDropProvider key={dnd.resetKey} sensors={dndSensors} onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
        <div className={styles.fieldGrid} data-drag-active={Boolean(dnd.activeId) || undefined}>
          {dnd.ordered.map((field, index) => (
            <SortableFieldItem key={`${field.key}:${editor.revision}`} field={field} index={index} editor={editor} scope={scope} entity={entity} />
          ))}
          {!active.fields.length && <p className="py-6 text-sm text-muted">Esta categoria ainda não possui campos.</p>}
        </div>
        {dnd.message && <p role="status" className="sr-only">{dnd.message}</p>}
      </DragDropProvider>
    );
  }
  return (
    <div className={styles.fieldGrid}>
      {active.fields.map((field) => (
        <FieldReadRow key={`${field.key}:${editor.revision}`} field={field} scope={scope} entityId={entity} entities={entities} />
      ))}
      {!active.fields.length && <p className="py-6 text-sm text-muted">Esta categoria ainda não possui campos.</p>}
    </div>
  );
}
