import { useCodexImpact } from "@/hooks/useCodexImpact";
import { useRef, useState } from "react";
import { updateBook } from "@/lib/api/books";
import { updateSeries } from "@/lib/api/series";
import { useLibraryDrag } from "@/hooks/useLibraryDrag";
import { libraryMoveInput, librarySeriesMoveInput } from "@/utils/libraryMove";
import type { Book } from "@/types/book";
import type { BookSeries } from "@/types/series";
import type { LibraryCollection, LibraryDragSource, LibraryMoveTarget, LibraryScope } from "@/types/library";

export function useLibraryMove(books: Book[], series: BookSeries[], disabled: boolean,
  scope: LibraryScope, collections: LibraryCollection[], view: "grid" | "list", filtered: boolean,
  reorder: (ids: string[]) => Promise<void | boolean>,
) {
  const impact = useCodexImpact();
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [movingBook, setMovingBook] = useState<Book | null>(null);
  const [movingSeries, setMovingSeries] = useState<BookSeries | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const close = () => { if (!locked.current) { setMovingBook(null); setMovingSeries(null); } };

  async function run(check: () => Promise<boolean>, action: () => Promise<unknown>, title: string, target: LibraryMoveTarget) {
    if (locked.current || disabled) return false;
    locked.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!await check()) return false;
      await action();
      setMovingBook(null);
      setMovingSeries(null);
      setAnnouncement(`“${title}” movido para ${target.kind === "root" ? "a Biblioteca" : target.collection.name}.`);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível salvar o vínculo. Tente novamente.");
      return false;
    } finally { locked.current = false; setBusy(false); }
  }

  async function move(id: string, target: LibraryMoveTarget) {
    const book = books.find((item) => item.id === id);
    if (!book) return;
    const input = libraryMoveInput(book, target);
    if (!input) { close(); return; }
    return run(() => impact.confirm({ profile_id: book.profile_id, book_id: id }, book.title,
      input.clear_series ? null : input.series_id ?? book.series_id,
      input.clear_universe ? null : input.universe_id ?? book.universe_id), () => updateBook(id, input), book.title, target);
  }
  async function moveSeries(id: string, target: LibraryMoveTarget) {
    const item = series.find((item) => item.id === id);
    if (!item) return;
    const input = librarySeriesMoveInput(item, target);
    if (!input) { close(); return; }
    return run(() => impact.confirm({ profile_id: item.profile_id, series_id: id }, item.name,
      null, input.universe_id), () => updateSeries(id, input), item.name, target);
  }
  function canMove(source: LibraryDragSource, target: LibraryMoveTarget) {
    if (disabled || locked.current) return false;
    if (source.kind === "series") {
      const item = series.find((item) => item.id === source.id);
      return Boolean(item && librarySeriesMoveInput(item, target));
    }
    const book = books.find((item) => item.id === source.id);
    return Boolean(book && libraryMoveInput(book, target));
  }
  const drag = useLibraryDrag(scope, collections, books, view, disabled || busy, filtered, canMove,
    (source, target) => source.kind === "series" ? moveSeries(source.id, target) : move(source.id, target),
    reorder);
  return {
    ...drag, impact, busy, movingBook, movingSeries, error, announcement, move, moveSeries, canMove, close,
    clearError: () => setError(null),
    open: (book: Book) => { setError(null); setMovingSeries(null); setMovingBook(book); },
    openSeries: (item: BookSeries) => { setError(null); setMovingBook(null); setMovingSeries(item); },
  };
}
export type LibraryMove = ReturnType<typeof useLibraryMove>;
