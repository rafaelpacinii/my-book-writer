import { Link } from "react-router";
import { BookOpen } from "lucide-react";
import { BookSectionCard } from "@/components/books/shared/BookSectionPage";
import type { PdfExportInfo } from "@/types/export";

export function ExportReviewCard({ bookId, info }: { bookId: string; info: PdfExportInfo }) {
  const query = `?bookId=${encodeURIComponent(bookId)}`;
  return (
    <BookSectionCard className="lg:sticky lg:top-6 lg:col-span-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-foreground">Antes de exportar</h2>
        <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
          Revisão da obra
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Confira a ordem dos {info.chapter_count} capítulo(s), as páginas iniciais e a diagramação antes de gerar o arquivo.
      </p>
      <Link to={`/books/preview${query}`}
        className="my-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-control-border px-4 text-sm font-semibold text-foreground hover:bg-surface-hover"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />Ver livro completo
      </Link>
      <div className="flex flex-col gap-3 border-t border-border pt-5 text-sm">
        <Link to={`/books/front-matter${query}`} className="text-primary hover:underline">Ajustar páginas iniciais</Link>
        <Link to={`/books/settings${query}`} className="text-primary hover:underline">Ajustar configurações do livro</Link>
        <Link to={`/books/view${query}`} className="text-muted hover:text-foreground hover:underline">Voltar para a obra</Link>
      </div>
    </BookSectionCard>
  );
}
