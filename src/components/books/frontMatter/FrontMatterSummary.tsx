import { Link } from "react-router";
import { BookSectionCard } from "@/components/books/shared/BookSectionPage";
import { getFrontMatterSummaryPages } from "@/utils/preparationScope";
import type { SaveFrontMatterInput } from "@/types/frontMatter";

interface Props {
  bookId: string;
  bookTitle: string;
  form: SaveFrontMatterInput;
  isDirty: boolean;
}

export function FrontMatterSummary({ bookId, bookTitle, form, isDirty }: Props) {
  const pages = getFrontMatterSummaryPages(form);
  return (
    <BookSectionCard className="lg:sticky lg:top-6 lg:col-span-5">
      <h2 className="text-lg font-bold text-foreground">Organização do livro</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Sequência das páginas de abertura de <span className="font-semibold text-foreground">{bookTitle}</span> antes do primeiro capítulo.
      </p>
      <ol className="my-5 divide-y divide-border text-sm">
        {pages.map((page, index) => (
          <li key={page.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
            <span className="text-foreground">{index + 1}. {page.label}</span>
            <span className={
              page.state === "pending" || page.state === "blocked" ? "text-xs font-semibold text-warning"
                : page.state === "included" ? "text-xs font-semibold text-primary" : "text-xs text-muted"
            }>
              {page.stateText}
            </span>
          </li>
        ))}
      </ol>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        {isDirty ? "Há alterações pendentes. Salve antes de conferir a prévia completa." : "Salve as alterações antes de conferir o livro completo."}
      </p>
      <Link to={`/books/preview?bookId=${encodeURIComponent(bookId)}`} className="text-sm font-semibold text-primary hover:underline">
        Conferir livro completo
      </Link>
    </BookSectionCard>
  );
}
