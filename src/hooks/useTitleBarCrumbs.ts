import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useBookCrumbs } from "@/hooks/useBookCrumbs";
import type { Book } from "@/types/book";
import type { TitleBarCrumb } from "@/types/navigation";
import { useLibraryCrumbs } from "@/hooks/useLibraryCrumbs";
import { getBookById } from "@/lib/api/books";
import { subscribeDataChanges } from "@/lib/data/changes";
import { useCodexSheetPage } from "@/hooks/useCodexSheetPage";
import {
  CODEX_SECTION_LABELS,
  codexHref,
  codexProjectFromParams,
  codexSheetHref,
  resolveCodexRouteSection,
} from "@/utils/codexHub";

export type { TitleBarCrumb } from "@/types/navigation";

const subPages: Record<string, string> = {
  "/books/editor": "Editor",
  "/books/preview": "Prévia",
  "/books/export": "Exportar",
  "/books/versions": "Histórico",
  "/books/front-matter": "Pré-textuais",
  "/books/settings": "Configurações",
};

export function useTitleBarCrumbs(): TitleBarCrumb[] {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const codex = useCodexSheetPage(pathname === "/codex/sheet" || pathname === "/codex/editor");
  const libraryCrumbs = useLibraryCrumbs(pathname === "/library" || pathname.startsWith("/codex"), searchParams.get("seriesId"), searchParams.get("universeId"));
  const bookId = searchParams.get("bookId") || (pathname === "/books/view" ? searchParams.get("id") ?? "" : "");
  const chapterId = searchParams.get("chapterId") ?? "";
  const [book, setBook] = useState<Book | null>(null);

  const currentBook = book?.id === bookId ? book : null;
  const ancestors = useBookCrumbs(currentBook);

  useEffect(() => {
    if (!bookId) return;
    let active = true;
    let sequence = 0;
    const load = () => {
      const request = ++sequence;
      void getBookById(bookId).then((loaded) => {
        if (active && request === sequence) setBook(loaded);
      }).catch((error: unknown) => {
        if (!active || request !== sequence) return;
        setBook(null);
        console.warn("Não foi possível carregar o título do livro na barra de navegação.", error);
      });
    };
    load();
    const unsubscribe = subscribeDataChanges((change) => {
      if (change === "books" || change === "series" || change === "universes" || change === "restore") load();
    });
    return () => { active = false; unsubscribe(); };
  }, [bookId]);

  if (pathname === "/library") return libraryCrumbs;
  if (pathname.startsWith("/codex")) {
    const project = codexProjectFromParams(searchParams);
    const path = bookId ? [...ancestors, { label: currentBook?.title || "Livro",
      href: "/books/view?" + new URLSearchParams({ bookId }) }] : libraryCrumbs;
    const codexOverviewHref = project ? codexHref(project, "all", "overview") : "/codex";
    const codexEntriesHref = project ? codexHref(project, "all", "entries") : "/codex";
    const section = resolveCodexRouteSection(pathname, searchParams);
    path.push({ label: "Códice", href: codexOverviewHref });
    if (pathname === "/codex/sheet" || pathname === "/codex/editor") {
      path.push({ label: CODEX_SECTION_LABELS.entries, href: codexEntriesHref });
      const entityId = searchParams.get("entityId");
      const sheetHref = codex.scope && entityId ? codexSheetHref(codex.scope, entityId) : undefined;
      path.push({ label: codex.sheet?.entity.name ?? "Ficha", href: pathname === "/codex/editor" ? sheetHref : undefined });
      if (pathname === "/codex/editor") path.push({ label: "Documento" });
    } else {
      path.push({ label: CODEX_SECTION_LABELS[section] });
    }
    return path;
  }
  if (pathname === "/books/new") return [{ label: "Biblioteca", href: "/library" }, { label: "Novo livro" }];
  if (pathname.startsWith("/books/")) {
    const bookLabel = currentBook?.title.trim() || "Livro";
    const bookHref = bookId ? `/books/view?bookId=${encodeURIComponent(bookId)}` : undefined;
    if (pathname === "/books/view") return [...ancestors, { label: bookLabel }];
    const subLabel = subPages[pathname];
    return [
      ...ancestors,
      { label: bookLabel, href: bookHref },
      ...(pathname === "/books/versions" && bookId && chapterId ? [{
        label: "Editor",
        href: `/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapterId)}`,
      }] : []),
      ...(subLabel ? [{ label: subLabel }] : []),
    ];
  }
  if (pathname === "/settings") return [{ label: "Configurações" }];
  return [];
}

