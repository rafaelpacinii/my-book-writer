import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useLibraryDisplay } from "@/hooks/useLibraryDisplay";
import { libraryCollections, libraryEntries, libraryScope, filterLibraryEntries } from "@/utils/libraryExplorer";
import type { Book } from "@/types/book";
import type { BookSeries } from "@/types/series";
import type { Universe } from "@/types/universe";
import type { LibrarySort, LibraryTypeFilter } from "@/types/library";
import { libraryTypeEntries, libraryTypeIsAvailable } from "@/utils/libraryTypeFilter";

export function useLibraryExplorer(books: Book[], series: BookSeries[], universes: Universe[]) {
  const [params] = useSearchParams();
  const display = useLibraryDisplay();
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("");
  const [sortOrder, setSortOrder] = useState<LibrarySort>("recent");
  const [requestedType, setTypeFilter] = useState<LibraryTypeFilter>("all");
  const collections = useMemo(() => libraryCollections(books, series, universes), [books, series, universes]);
  const scope = libraryScope(collections, params.get("seriesId"), params.get("universeId"));
  const typeFilter = libraryTypeIsAvailable(requestedType, scope.kind) ? requestedType : "all";
  const scopedEntries = libraryEntries(books, collections, scope);
  const typedEntries = libraryTypeEntries(books, collections, scope, scopedEntries, typeFilter);
  const results = scope.kind === "root" && searchQuery.trim() && typeFilter === "all"
    ? [...collections, ...books.map(book => ({ kind: "book" as const, book }))] : typedEntries;
  const entries = filterLibraryEntries(results, { searchQuery, formatFilter, sortOrder }, scope.kind === "series");
  return {
    ...display, collections, scope, scopedEntries, entries,
    searchQuery, setSearchQuery, formatFilter, setFormatFilter, sortOrder, setSortOrder, typeFilter, setTypeFilter,
    isFiltered: Boolean(searchQuery.trim() || formatFilter || (scope.kind !== "series" && typeFilter !== "all")),
    handleClearFilters: () => { setSearchQuery(""); setFormatFilter(""); setTypeFilter("all"); },
  };
}
