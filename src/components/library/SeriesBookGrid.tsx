import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DragHandle } from "@/components/drag/DragHandle";
import { BookCard } from "@/components/library/BookCard";
import { moveSeriesBook } from "@/utils/librarySeries";
import type { LibraryMove } from "@/hooks/useLibraryMove";
import type { Book } from "@/types/book";
import type { ReactNode } from "react";
import styles from "@/components/library/libraryWorkspace.module.css";

interface Props {
  books: Book[];
  allBooks: Book[];
  formatMap: Map<string, string>;
  fontMap: Map<string, string>;
  view: "grid" | "list";
  disabled: boolean;
  filtered: boolean;
  move: LibraryMove;
  onReorder: (ids: string[]) => Promise<void | boolean>;
  creation?: ReactNode;
}

export function SeriesBookGrid({ books, allBooks, formatMap, fontMap, view, disabled, filtered, onReorder, move, creation }: Props) {
  const byId = new Map(books.map(book => [book.id, book]));
  const ordered = move.ids.flatMap(id => byId.has(id) ? [byId.get(id)!] : []);
  function step(id: string, index: number) {
    const next = moveSeriesBook(allBooks, id, allBooks[index].id);
    if (next) void onReorder(next);
  }
  return (
    <>
      {filtered && <p className="mb-2 text-xs text-muted">Limpe os filtros para reordenar pelo arraste.</p>}
      <div className={`${view === "grid" ? "book-grid" : "book-list"} ${styles.seriesGrid}`}
        aria-busy={disabled} {...move.scope}>
        {creation}
        {ordered.map((book, index) => {
          const position = allBooks.findIndex(item => item.id === book.id);
          return (
            <div key={book.id} data-series-book={book.id} {...move.item(book.id)}
              className="flex min-w-0 flex-col [&>article]:flex-1 rounded-lg outline-primary data-[dragging=true]:outline-2">
              <BookCard book={book} index={index}
                formatName={formatMap.get(book.format_id)} fontName={fontMap.get(book.font_preset_id)}
                onMove={() => move.open(book)} disabled={disabled} />
              <div className="flex items-center justify-end gap-1 py-2" aria-label={`Ordem de ${book.title}`}>
                <DragHandle label={`Arrastar ${book.title}`} binding={move.handle(book.id)} disabled={disabled} />
                <Button type="button" variant="ghost" disabled={disabled || position === 0}
                  onClick={() => step(book.id, position - 1)} aria-label={`Antecipar ${book.title}`} className="!px-2">
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" disabled={disabled || position === allBooks.length - 1}
                  onClick={() => step(book.id, position + 1)} aria-label={`Adiar ${book.title}`} className="!px-2">
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
