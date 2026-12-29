import { useEffect, useState } from "react";
import { Link } from "react-router";
import { PageContent } from "@/components/shared/PageContent";
import { getBookById } from "@/lib/api/books";
import { listChapters } from "@/lib/api/chapters";
import { clearEditorReturnAnchor } from "@/lib/codex/handoff";

interface Props {
  bookId: string;
}

export function EditorNotFound({ bookId }: Props) {
  const [fallback, setFallback] = useState<{ bookExists: boolean; firstChapterId: string | null }>({
    bookExists: true,
    firstChapterId: null,
  });

  useEffect(() => {
    clearEditorReturnAnchor();
    if (!bookId) {
      setFallback({ bookExists: false, firstChapterId: null });
      return;
    }
    let active = true;
    void Promise.all([getBookById(bookId), listChapters(bookId)])
      .then(([book, chapters]) => {
        if (!active) return;
        const alive = Boolean(book && !book.deleted_at);
        const first = alive ? (chapters[0]?.id ?? null) : null;
        setFallback({ bookExists: alive, firstChapterId: first });
      })
      .catch(() => { if (active) setFallback({ bookExists: false, firstChapterId: null }); });
    return () => { active = false; };
  }, [bookId]);

  return (
    <PageContent>
      <div className="mx-auto max-w-4xl rounded-xl border border-border bg-surface p-8 py-16 text-center">
        <h2 className="font-serif text-2xl font-normal text-foreground">Capítulo não encontrado</h2>
        <p className="mt-2 text-sm text-muted">
          O capítulo solicitado foi removido ou não está mais disponível. Nenhuma posição antiga foi aplicada.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {fallback.firstChapterId && (
            <Link to={`/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(fallback.firstChapterId)}`}
              className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
              Abrir primeiro capítulo disponível
            </Link>
          )}
          <Link to={fallback.bookExists ? `/books/view?bookId=${encodeURIComponent(bookId)}` : "/library"}
            className="inline-flex h-9 items-center rounded-lg border border-control-border bg-background px-4 text-sm font-medium text-foreground hover:bg-surface-hover">
            {fallback.bookExists ? "Voltar para o livro" : "Voltar para a Biblioteca"}
          </Link>
        </div>
      </div>
    </PageContent>
  );
}
