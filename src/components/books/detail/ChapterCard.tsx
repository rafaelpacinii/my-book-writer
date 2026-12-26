import { Link } from "react-router";
import { ChapterCardHeader } from "./ChapterCardHeader";
import { ChapterCardFooter } from "./ChapterCardFooter";
import { useChapterReviewStatus } from "@/hooks/useChapterReviewStatus";
import type { ChapterCardProps } from "./chapterCardTypes";
import styles from "./book.module.css";

export function ChapterCard(props: ChapterCardProps) {
  const { chapter, bookId, index, label, totalChapters } = props;
  const review = useChapterReviewStatus(chapter.id, chapter.content_revision);
  const query = new URLSearchParams({ bookId, chapterId: chapter.id });

  return (
    <div {...props.item} className="grid min-w-0 rounded-lg outline-primary data-[dragging=true]:outline-2">
      <article data-chapter-id={chapter.id} aria-label={chapter.title} data-motion="card" className={styles.card}>
        <div>
          <ChapterCardHeader
            chapterNumber={label}
            title={chapter.title}
            dragId={props.dragId}
            handleRef={props.handleRef}
            handle={props.handle}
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
    </div>
  );
}
