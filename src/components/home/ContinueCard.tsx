import { ArrowUpRight } from "lucide-react";
import type { Book } from "@/types/book";
import { LinkButton } from "@/components/ui/LinkButton";
import { BookObject } from "@/components/shared/BookObject";
import { useWritingResume } from "@/hooks/useWritingResume";
import { updatedLabel } from "./updatedLabel";
import styles from "./home.module.css";

export function ContinueCard({ book }: { book: Book }) {
  const resume = useWritingResume(book.profile_id);
  const matched = resume.status?.book_id === book.id ? resume.target : null;
  const href = matched?.href ?? `/books/view?bookId=${encodeURIComponent(book.id)}`;
  const actionLabel = matched?.label ?? "Retomar meu livro";

  return (
    <section aria-label="Retomar seu livro" className={styles.lead}>
      <BookObject book={book} />
      <div className="min-w-0">
        <p className="editorial-eyebrow">Última obra atualizada</p>
        <h2>{book.title}</h2>
        <p>{book.author_name || "Autor"} · {updatedLabel(book.updated_at)}</p>
        <LinkButton data-home-primary to={href}>
          {actionLabel} <ArrowUpRight size={16} aria-hidden="true" />
        </LinkButton>
      </div>
    </section>
  );
}
