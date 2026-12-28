import { LibraryResumeStrip } from "@/components/library/LibraryResumeStrip";
import { LibraryResultsBar } from "@/components/library/LibraryResultsBar";
import { LibraryGroups } from "@/components/library/LibraryGroups";
import { LibraryEntryGrid } from "@/components/library/LibraryEntryGrid";
import { LibraryEmpty } from "@/components/library/LibraryEmpty";
import { LibraryFolderEmpty } from "@/components/library/LibraryFolderEmpty";
import { LibraryNoResults } from "@/components/library/LibraryNoResults";
import { SeriesBookGrid } from "@/components/library/SeriesBookGrid";
import { DragFloatingPreview } from "@/components/drag/DragFloatingPreview";
import { LinkButton } from "@/components/ui/LinkButton";
import type { useLibrary } from "@/hooks/useLibrary";

export function LibraryContent({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  if (lib.scope.kind === "missing") return (
    <div className="rounded-xl border border-border bg-surface p-8 text-center">
      <h2 className="font-display text-2xl">Coleção não encontrada</h2>
      <p className="mt-2 text-sm text-muted">Ela pode ter sido excluída ou movida.</p>
      <LinkButton to="/library" className="mt-5">Voltar à Biblioteca</LinkButton>
    </div>
  );
  const scope = lib.scope;
  const dragging = lib.move.dragging;
  const draggedEntry = dragging
    ? lib.entries.find((e) => (e.kind === "book" ? e.book.id : e.collection.id) === dragging.id)
    : undefined;
  const draggedTitle = draggedEntry
    ? draggedEntry.kind === "book" ? draggedEntry.book.title : draggedEntry.collection.name
    : dragging ? (dragging.kind === "book" ? "Livro" : "Série") : undefined;
  return (
    <section aria-label="Seu acervo" className={scope.kind === "root" ? "flex flex-col" : undefined}>
      {scope.kind === "root" && <LibraryResumeStrip lib={lib} />}
      <LibraryResultsBar lib={lib} />
      <p role="status" className={lib.move.feedback ? "pointer-events-none fixed bottom-4 right-4 z-40 max-w-xs rounded-lg border border-border bg-surface p-3 text-xs text-foreground shadow-sm" : "sr-only"}>
        {lib.move.feedback || lib.move.message}
      </p>
      <DragFloatingPreview active={Boolean(dragging)} title={draggedTitle} subtitle={lib.move.feedback || undefined} />
      {lib.entries.length ? scope.kind === "series" ? (
        <section aria-label={`Série ${scope.collection.name}`}>
          <SeriesBookGrid books={lib.entries.flatMap((entry) => entry.kind === "book" ? [entry.book] : [])}
            allBooks={scope.books} formatMap={lib.formatMap} fontMap={lib.fontMap} view={lib.view}
            disabled={lib.busy} move={lib.move}
            filtered={lib.isFiltered} onReorder={(ids) => lib.seriesManager.reorder(scope.collection.id, ids)} />
        </section>
      ) : <LibraryGroups lib={lib} /> : <div className="flex flex-col gap-6">
        <LibraryEntryGrid entries={[]} lib={lib} includeCreate />
        {lib.isFiltered ? <LibraryNoResults onClearFilters={lib.handleClearFilters} />
          : scope.kind !== "root" ? <LibraryFolderEmpty kind={scope.kind} /> : <LibraryEmpty />}
      </div>}
    </section>
  );
}
