import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { useSortableListDnd } from "@/hooks/drag/useSortableListDnd";
import type { ChapterSummary } from "@/types/chapter";
import { SortableChapterItem } from "./SortableChapterItem";
import { ChapterCard } from "./ChapterCard";
import { EmptyChaptersNotice } from "./EmptyChaptersNotice";
import { labelChapters } from "./chapterLabels";
import styles from "./book.module.css";

interface Props {
  chapters: ChapterSummary[];
  bookId: string;
  onNewChapter: () => void;
  onRename: (chapter: ChapterSummary) => void;
  onDelete: (chapter: ChapterSummary) => void;
  onDropReorder: (sourceIndex: number, targetIndex: number, restoreLink?: boolean) => Promise<void | boolean>;
}

export function ChaptersGrid({ chapters, bookId, onNewChapter, onRename, onDelete, onDropReorder }: Props) {
  const dnd = useSortableListDnd(chapters, (source, target) => onDropReorder(source, target, false));
  if (!chapters.length) return <EmptyChaptersNotice onCreate={onNewChapter} />;

  const labeled = labelChapters(dnd.ordered);
  const activeEntry = dnd.activeId ? labeled.find((entry) => entry.chapter.id === dnd.activeId) : undefined;

  return (
    <DragDropProvider key={dnd.resetKey} sensors={dndSensors} onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
      <div className={styles.grid} data-drag-active={Boolean(dnd.activeId) || undefined}>
        {labeled.map(({ chapter, label }, index) => (
          <SortableChapterItem
            key={chapter.id}
            chapter={chapter}
            bookId={bookId}
            index={index}
            label={label}
            totalChapters={chapters.length}
            onRename={() => onRename(chapter)}
            onDelete={() => onDelete(chapter)}
            onMoveUp={() => onDropReorder(index, index - 1)}
            onMoveDown={() => onDropReorder(index, index + 1)}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(.16, 1, .3, 1)" }}>
        {activeEntry ? (
          <div data-dnd-card="true" className="pointer-events-none rounded-xl">
            <ChapterCard chapter={activeEntry.chapter} bookId={bookId} index={0} label={activeEntry.label}
              totalChapters={chapters.length} onRename={() => {}} onDelete={() => {}}
              onMoveUp={() => {}} onMoveDown={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
      <p role="status" className="sr-only">{dnd.message}</p>
    </DragDropProvider>
  );
}
