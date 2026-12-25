import { CatalogResults } from "@/components/shared/CatalogResults";
import { LibraryBreadcrumbs } from "@/components/library/LibraryBreadcrumbs";
import type { useLibrary } from "@/hooks/useLibrary";

export function LibraryResultsBar({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  const count = lib.entries.length;
  return (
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
  );
}
