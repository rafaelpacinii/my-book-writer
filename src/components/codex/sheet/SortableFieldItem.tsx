import { GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/react/sortable";
import { FieldRow } from "@/components/codex/sheet/FieldRow";
import type { DraftField } from "@/types/codexEditing";
import type { CodexScopeInput } from "@/types/codex";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  field: DraftField;
  index: number;
  editor: CodexStructureEditor;
  scope: CodexScopeInput;
  entity: string;
}

export function SortableFieldItem({ field, index, editor, scope, entity }: Props) {
  const { ref, handleRef, isDragging } = useSortable({ id: field.key, index });
  const dragHandle = (
    <button ref={handleRef} type="button" data-drag-handle={field.key} aria-label={`Reordenar ${field.label}`}
      className="inline-flex h-6 w-6 cursor-grab items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-foreground active:cursor-grabbing">
      <GripVertical size={14} aria-hidden="true" />
    </button>
  );

  return (
    <div ref={ref} data-drag-id={field.key} data-dragging={isDragging || undefined}
      data-field-type={field.field_type}
      className={`${styles.field} rounded-lg outline-primary data-[dragging=true]:opacity-35 data-[dragging=true]:outline-2 data-[dragging=true]:outline-dashed`}>
      <FieldRow field={field} index={index} editor={editor} scope={scope} entity={entity} dragHandle={dragHandle} />
    </div>
  );
}
