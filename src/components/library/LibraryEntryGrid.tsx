import { DragHandle } from "@/components/drag/DragHandle";
import { CollectionCard } from "@/components/library/CollectionCard";
import { BookCard } from "@/components/library/BookCard";
import { LibraryCreateMenu } from "@/components/library/LibraryCreateMenu";
import type { LibraryEntry } from "@/types/library";
import type { useLibrary } from "@/hooks/useLibrary";

export function LibraryEntryGrid({ entries, lib, includeCreate = false }: {
  entries: LibraryEntry[]; lib: ReturnType<typeof useLibrary>; includeCreate?: boolean;
}) {
  return (
    <div className={lib.view === "grid" ? "book-grid" : "book-list"} data-drag-active={Boolean(lib.move.state) || undefined}>
      {includeCreate && <LibraryCreateMenu lib={lib} />}
      {entries.map((entry, index) => entry.kind === "book" ? (
        <div key={`book:${entry.book.id}`} {...lib.move.item(entry.book.id)} className="grid min-w-0 rounded-lg outline-primary data-[dragging=true]:outline-2">
          <BookCard book={entry.book} index={index}
          formatName={lib.formatMap.get(entry.book.format_id)} fontName={lib.fontMap.get(entry.book.font_preset_id)}
          handle={<DragHandle label={`Arrastar ${entry.book.title}`} binding={lib.move.handle(entry.book.id)}
            disabled={lib.busy} className="absolute left-2 top-2 z-30 bg-surface" />}
          onMove={() => lib.move.open(entry.book)} disabled={lib.busy} />
        </div>
      ) : <CollectionCard key={`${entry.kind}:${entry.collection.id}`} entry={entry} lib={lib} />)}
    </div>
  );
}
