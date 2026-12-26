import { useSortable } from "@dnd-kit/react/sortable";
import { EditorSidebarItem } from "./EditorSidebarItem";

interface Props {
  id: string;
  index: number;
  badge: string;
  title: string;
  isActive: boolean;
  onClick: () => void;
  onDeleteClick?: () => void;
}

export function SortableSidebarItem(p: Props) {
  const { ref, handleRef, isDragging } = useSortable({
    id: p.id,
    index: p.index,
  });

  return (
    <div
      ref={ref}
      data-drag-id={p.id}
      data-dragging={isDragging || undefined}
      className="rounded-lg outline-primary data-[dragging=true]:opacity-35 data-[dragging=true]:outline-2 data-[dragging=true]:outline-dashed"
    >
      <EditorSidebarItem
        badge={p.badge}
        title={p.title}
        isActive={p.isActive}
        dragId={p.id}
        handleRef={handleRef}
        onClick={p.onClick}
        onDeleteClick={p.onDeleteClick}
      />
    </div>
  );
}
