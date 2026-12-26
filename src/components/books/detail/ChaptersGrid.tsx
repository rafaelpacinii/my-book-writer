import type { ChapterSummary } from "@/types/chapter";
import { ChapterCard } from "./ChapterCard";
import { EmptyChaptersNotice } from "./EmptyChaptersNotice";
import { useChapterOrder } from "@/hooks/drag/useChapterOrder";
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
  const dnd = useChapterOrder(bookId, chapters, "grid", (source, target) => onDropReorder(source, target, false));
  if (!chapters.length) return <EmptyChaptersNotice onCreate={onNewChapter} />;

  return (
    <>
      <div className={styles.grid} {...dnd.scope}>
        {labelChapters(dnd.chapters).map(({ chapter, label }, index) => (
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
            item={dnd.item(chapter.id)}
            handle={dnd.handle(chapter.id)}
          />
        ))}
      </div>
      <p role="status" className="sr-only">{dnd.message}</p>
    </>
  );
}
