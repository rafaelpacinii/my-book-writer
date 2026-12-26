import { useSortable } from "@dnd-kit/react/sortable";
import { ChapterCard } from "./ChapterCard";
import type { ChapterSummary } from "@/types/chapter";

interface Props {
  chapter: ChapterSummary;
  bookId: string;
  index: number;
  label: string;
  totalChapters: number;
  onRename: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function SortableChapterItem(p: Props) {
  const { ref, handleRef, isDragging } = useSortable({
    id: p.chapter.id,
    index: p.index,
  });

  return (
    <div
      ref={ref}
      data-drag-id={p.chapter.id}
      data-dragging={isDragging || undefined}
      className="grid min-w-0 rounded-xl outline-primary data-[dragging=true]:opacity-35 data-[dragging=true]:outline-2 data-[dragging=true]:outline-dashed"
    >
      <ChapterCard
        chapter={p.chapter}
        bookId={p.bookId}
        index={p.index}
        label={p.label}
        totalChapters={p.totalChapters}
        dragId={p.chapter.id}
        handleRef={handleRef}
        onRename={p.onRename}
        onDelete={p.onDelete}
        onMoveUp={p.onMoveUp}
        onMoveDown={p.onMoveDown}
      />
    </div>
  );
}
