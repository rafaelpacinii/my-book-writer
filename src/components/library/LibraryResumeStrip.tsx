import { Link } from "react-router";
import { BookMarked } from "lucide-react";
import { BookObject } from "@/components/shared/BookObject";
import { useProfile } from "@/hooks/useProfile";
import { useWritingResume } from "@/hooks/useWritingResume";
import { updatedLabel } from "@/components/home/updatedLabel";
import { codexHref } from "@/utils/codexHub";
import type { useLibrary } from "@/hooks/useLibrary";
import styles from "./libraryResume.module.css";

export function LibraryResumeStrip({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  const { profile } = useProfile();
  const { status, target } = useWritingResume(profile?.id);
  if (lib.scope.kind !== "root" || !status || !target) return null;
  const book = lib.books.find((b) => b.id === status.book_id);
  if (!book) return null;

  const wordsLabel = `${status.book_word_count.toLocaleString("pt-BR")} palavras`;
  const chapterLine = status.chapter_status === "valid" && status.chapter_title
    ? status.chapter_title
    : status.chapter_status === "missing_chapter"
      ? "Capítulo anterior indisponível"
      : "Nenhum capítulo criado ainda";

  return (
    <section aria-label="Continuar escrevendo"
      className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className={styles.cover}><BookObject book={book} /></div>
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl leading-tight text-foreground">{book.title}</h2>
          <p className="truncate text-xs font-medium text-foreground">{chapterLine}</p>
          <p className="text-xs text-muted">{updatedLabel(status.resume?.last_opened_at ?? status.book_updated_at)} · {wordsLabel}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={target.href}
          className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover">
          {target.label}
        </Link>
        <Link to={codexHref({ id: book.id, kind: "book" }, "all", "overview")}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-control-border bg-background px-3 text-xs font-medium text-foreground hover:bg-surface-hover">
          <BookMarked size={14} aria-hidden="true" />Abrir Códice
        </Link>
      </div>
    </section>
  );
}
