import { GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/react/sortable";
import type { DraftCategory } from "@/types/codexEditing";

interface Props {
  category: DraftCategory;
  index: number;
  selected: boolean;
  tabId: string;
  panelId: string;
  onSelect: () => void;
}

export function SortableCategoryTab({ category, index, selected, tabId, panelId, onSelect }: Props) {
  const { ref, handleRef, isDragging } = useSortable({ id: category.key, index });
  const setRefs = (el: HTMLButtonElement | null) => { ref(el); handleRef(el); };
  return (
    <button ref={setRefs} id={tabId} type="button" data-motion="tab" role="tab"
      data-drag-id={category.key} data-drag-handle={category.key} data-dragging={isDragging || undefined}
      aria-selected={selected} aria-controls={panelId}
      tabIndex={selected ? 0 : -1} onClick={onSelect} title={category.name}
      className="inline-flex items-center gap-1 data-[dragging=true]:opacity-40">
      <GripVertical size={12} aria-hidden="true" className="shrink-0 opacity-60" />
      <span className="max-w-44 truncate">{category.name}</span>
    </button>
  );
}
