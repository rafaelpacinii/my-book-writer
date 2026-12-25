import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { BookObject } from "@/components/shared/BookObject";
import type { Book } from "@/types/book";
import { LibraryLink } from "./Greeting";
import { updatedLabel } from "./updatedLabel";
import styles from "./home.module.css";

export function RecentBooks({ books }: { books: Book[] }) {
  return (
    <section className={styles.recent} aria-labelledby="home-recent">
      <header>
        <h2 id="home-recent">Outras obras recentes</h2>
        <LibraryLink />
      </header>
      <ul className={styles.items}>
        {books.map(book => (
          <li key={book.id}>
            <BookObject book={book} />
            <div className="min-w-0">
              <h3>
                <Link to={`/books/view?bookId=${encodeURIComponent(book.id)}`}>
                  {book.title}
                </Link>
              </h3>
              <p>{updatedLabel(book.updated_at)}</p>
            </div>
            <ArrowUpRight size={16} aria-hidden="true" />
          </li>
        ))}
      </ul>
    </section>
  );
}
