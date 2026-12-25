import { BookObject } from "@/components/shared/BookObject";
import type { Book } from "@/types/book";
import { BookDetailActions } from "./BookDetailActions";
import styles from "./book.module.css";

interface Props {
  book: Book;
  formatName?: string;
  fontName?: string;
}

export function BookDetailHeader({ book, formatName, fontName }: Props) {
  return (
    <div className={styles.intro}>
      <BookObject book={book} />
      <div className="min-w-0">
        <h1 className={styles.title}>{book.title}</h1>
        <p className="mt-1.5 text-[13px] text-muted">
          {[book.author_name || "Autor", formatName, fontName].filter(Boolean).join("  ·  ")}
        </p>
      </div>
      <BookDetailActions bookId={book.id} />
    </div>
  );
}
