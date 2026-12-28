import { CatalogResults } from "@/components/shared/CatalogResults";
import { LibraryBreadcrumbs } from "@/components/library/LibraryBreadcrumbs";
import { LibraryCreateHeaderButton } from "@/components/library/LibraryCreateHeaderButton";
import type { useLibrary } from "@/hooks/useLibrary";

export function LibraryResultsBar({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  const count = lib.entries.length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <CatalogResults
          title="Seu acervo"
          announceCount
          count={`(${count} ${count === 1 ? "item" : "itens"})`}
          label="Visualização da biblioteca"
          view={lib.view}
          onChange={lib.setView}
        >
          <LibraryBreadcrumbs lib={lib} />
        </CatalogResults>
      </div>
      <div className="mb-3 shrink-0"><LibraryCreateHeaderButton lib={lib} /></div>
    </div>
  );
}
