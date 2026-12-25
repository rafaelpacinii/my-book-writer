import { Link } from "react-router";
import { ChapterCardHeader } from "./ChapterCardHeader";
import { ChapterCardFooter } from "./ChapterCardFooter";
import { useChapterReviewStatus } from "@/hooks/useChapterReviewStatus";
import type { ChapterCardProps } from "./chapterCardTypes";
import styles from "./book.module.css";

export function ChapterCard(props: ChapterCardProps) {
  const { chapter, bookId, index, label, totalChapters, isDragging, isDragOver } = props;
  const review = useChapterReviewStatus(chapter.id, chapter.content_revision);
  const query = new URLSearchParams({ bookId, chapterId: chapter.id });

  return (
    <article
      data-chapter-id={chapter.id}
      data-target={isDragOver || undefined}
      aria-label={chapter.title}
      draggable
      onDragStart={props.onDragStart}
      onDragOver={props.onDragOver}
      onDragLeave={props.onDragLeave}
      onDrop={props.onDrop}
      onDragEnd={props.onDragEnd}
      className={styles.card}
      style={{ opacity: isDragging ? 0.45 : 1 }}
    >
      <div>
        <ChapterCardHeader
          chapterNumber={isDragOver ? "Soltar na posição " + (index + 1) : label}
          onRename={props.onRename}
          onMoveUp={props.onMoveUp}
          onMoveDown={props.onMoveDown}
          onDelete={props.onDelete}
          canMoveUp={index > 0}
          canMoveDown={index < totalChapters - 1}
        />
        <Link draggable={false} to={"/books/editor?" + query} title={chapter.title}>
          <h3 className="line-clamp-2">{chapter.title}</h3>
        </Link>
      </div>
      <ChapterCardFooter updatedAt={chapter.updated_at} review={review} />
    </article>
  );
}
