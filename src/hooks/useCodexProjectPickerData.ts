import { useMemo, useState } from "react";
import { useCodexContexts } from "@/hooks/useCodex";
import { useBooks } from "@/hooks/useBooks";
import { normalizeCodexSearch } from "@/utils/codexHub";
import type { CodexProjectKind } from "@/types/codex";

export interface PickerProjectItem {
  kind: CodexProjectKind;
  id: string;
  name: string;
  typeLabel: string;
  isArchived: boolean;
  hasCover: boolean;
  updatedAt: string;
}

const TYPE_LABELS: Record<CodexProjectKind, string> = {
  universe: "Universo",
  series: "Série",
  book: "Livro",
};

export function useCodexProjectPickerData(profileId: string | null) {
  const [search, setSearch] = useState("");
  const contexts = useCodexContexts(profileId ?? undefined);
  const { books } = useBooks(profileId ?? undefined);

  const items = useMemo<PickerProjectItem[]>(() => {
    const booksById = new Map(books.map((b) => [b.id, b]));
    const rows = contexts.contexts.map((ctx) => {
      const book = ctx.kind === "book" ? booksById.get(ctx.id) : undefined;
      return {
        kind: ctx.kind,
        id: ctx.id,
        name: ctx.name,
        typeLabel: TYPE_LABELS[ctx.kind],
        isArchived: ctx.is_archived,
        hasCover: Boolean(book?.card_image_asset_id),
        updatedAt: book?.updated_at ?? "",
      };
    });
    rows.sort((a, b) => Number(a.isArchived) - Number(b.isArchived)
      || b.updatedAt.localeCompare(a.updatedAt)
      || a.name.localeCompare(b.name, "pt-BR"));
    const needle = normalizeCodexSearch(search.trim());
    if (!needle) return rows;
    return rows.filter((item) => normalizeCodexSearch(`${item.name} ${item.typeLabel}`).includes(needle));
  }, [contexts.contexts, books, search]);

  return {
    search,
    setSearch,
    items,
    total: contexts.contexts.length,
    isLoading: contexts.isLoading,
    error: contexts.error,
    retry: contexts.refresh,
  };
}
