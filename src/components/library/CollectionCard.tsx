import { DragHandle } from "@/components/drag/DragHandle";
import { Link } from "react-router";
import { Layers, Orbit } from "lucide-react";
import { CollectionCover } from "@/components/library/CollectionCover";
import { CollectionActions } from "@/components/library/CollectionActions";
import { collectionHref } from "@/utils/libraryExplorer";
import type { LibraryCollection } from "@/types/library";
import type { useLibrary } from "@/hooks/useLibrary";

export function CollectionCard({ entry, lib }: { entry: LibraryCollection; lib: ReturnType<typeof useLibrary> }) {
  const { collection, books, kind } = entry;
  const label = kind === "series" ? "Série" : "Universo";
  const children = lib.collections.filter(c => c.kind === "series" && c.collection.universe_id === collection.id);
  const Icon = kind === "series" ? Layers : Orbit;
  return (
    <div className="grid min-w-0 rounded-lg outline-primary data-[dragging=true]:outline-2" {...lib.move.item(collection.id)}>
      <article className="book-card collection-card relative min-w-0 data-[drop-active=true]:outline-2 data-[drop-active=true]:outline-primary" data-collection-id={collection.id}
        data-motion="card" data-collection-kind={kind} draggable={false} {...lib.move.target(entry)}>
        {kind === "series" && (
          <DragHandle label={`Arrastar ${collection.name}`} binding={lib.move.handle(collection.id)}
            disabled={lib.busy} className="absolute left-2 top-2 z-30 bg-surface" />
        )}
        <CollectionCover books={books} kind={kind} />
        <CollectionActions entry={entry} disabled={lib.busy} onOpen={lib.handleClearFilters}
          onMove={entry.kind === "series" ? () => lib.move.openSeries(entry.collection) : undefined}
          onEdit={() => lib.editCollection(entry)} onDelete={() => lib.deleteCollection(entry)} />
        <div className="book-info min-w-0 px-px pt-[15px]">
          <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted">
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />{label}
          </span>
          <h2 className="font-display text-[23px] leading-[1.12]">
            <Link to={collectionHref(entry)} onClick={lib.handleClearFilters} draggable={false}
              aria-label={`Abrir ${label.toLowerCase()} ${collection.name}`}
              className="line-clamp-2 wrap-anywhere hover:text-primary after:absolute after:inset-0 after:rounded-md after:content-['']">
              {collection.name}
            </Link>
          </h2>
          <p className="mt-1.5 line-clamp-2 text-xs text-muted">{collection.description || (books.length ? "Abra para explorar os livros." : "Arraste livros para adicionar.")}</p>
          <div className="book-metadata mt-3 border-t border-border pt-2.5 text-xs text-muted">
            {kind === "universe" && <span>{children.length} {children.length === 1 ? "série" : "séries"} · </span>}
            <span>{books.length} {books.length === 1 ? "livro" : "livros"}</span>
          </div>
        </div>
      </article>
    </div>
  );
}
