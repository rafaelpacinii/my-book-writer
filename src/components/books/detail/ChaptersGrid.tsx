import type { ChapterSummary } from "@/types/chapter";
import { ChapterCard } from "./ChapterCard";
import { EmptyChaptersNotice } from "./EmptyChaptersNotice";
import { useChapterDragDrop } from "./useChapterDragDrop";
import { labelChapters } from "./chapterLabels";
import styles from "./book.module.css";

interface Props {
  chapters: ChapterSummary[];
  bookId: string;
  onNewChapter: () => void;
  onRename: (chapter: ChapterSummary) => void;
  onDelete: (chapter: ChapterSummary) => void;
  onDropReorder: (sourceIndex: number, targetIndex: number) => void;
}

export function ChaptersGrid({ chapters, bookId, onNewChapter, onRename, onDelete, onDropReorder }: Props) {
  const dnd = useChapterDragDrop(onDropReorder);
  if (!chapters.length) return <EmptyChaptersNotice onCreate={onNewChapter} />;

  return (
    <div className={styles.grid}>
      {labelChapters(chapters).map(({ chapter, label }, index) => (
        <ChapterCard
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
          isDragging={dnd.draggedIndex === index}
          isDragOver={dnd.draggedIndex !== null && dnd.dragOverIndex === index && dnd.draggedIndex !== index}
          onDragStart={(e) => dnd.handleDragStart(e, index)}
          onDragOver={(e) => dnd.handleDragOver(e, index)}
          onDragLeave={dnd.handleDragLeave}
          onDrop={(e) => dnd.handleDrop(e, index)}
          onDragEnd={dnd.handleDragEnd}
        />
      ))}
    </div>
  );
}
