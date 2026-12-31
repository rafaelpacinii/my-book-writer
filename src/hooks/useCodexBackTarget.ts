import { useEffect, useState } from "react";
import { getBookById } from "@/lib/api/books";
import { getChapterById } from "@/lib/api/chapters";
import { clearEditorReturnAnchor } from "@/lib/codex/handoff";

function defaultBackLabel(href: string): string {
  if (href.startsWith("/books/editor")) return "Voltar ao capítulo";
  const [pathname, search = ""] = href.split("?");
  if (pathname === "/home") return "Voltar ao Início";
  if (pathname === "/library") {
    const params = new URLSearchParams(search);
    const hasScope = Boolean(params.get("bookId") || params.get("seriesId") || params.get("universeId"));
    return hasScope ? "Voltar ao projeto" : "Voltar à Biblioteca";
  }
  return "Voltar ao projeto";
}

export function useCodexBackTarget(
  rawOrigin: string | null,
  fallbackHref: string,
): { href: string; label: string } {
  const target = rawOrigin ?? fallbackHref;
  const [resolved, setResolved] = useState<{ href: string; label: string }>({
    href: target,
    label: defaultBackLabel(target),
  });

  useEffect(() => {
    const dest = rawOrigin ?? fallbackHref;
    if (!rawOrigin || !rawOrigin.startsWith("/books/editor")) {
      setResolved({ href: dest, label: defaultBackLabel(dest) });
      return;
    }
    let active = true;
    const params = new URLSearchParams(rawOrigin.split("?")[1] ?? "");
    const bookId = params.get("bookId") ?? "";
    const chapterId = params.get("chapterId") ?? "";
    if (!bookId || !chapterId) {
      clearEditorReturnAnchor();
      setResolved({ href: fallbackHref, label: defaultBackLabel(fallbackHref) });
      return;
    }
    void Promise.all([getBookById(bookId), getChapterById(chapterId)])
      .then(([book, chapter]) => {
        if (!active) return;
        if (book && !book.deleted_at && chapter && !chapter.deleted_at && chapter.book_id === book.id) {
          setResolved({ href: rawOrigin, label: "Voltar ao capítulo" });
        } else if (book && !book.deleted_at) {
          clearEditorReturnAnchor();
          setResolved({ href: `/books/view?bookId=${encodeURIComponent(book.id)}`, label: "Voltar ao livro" });
        } else {
          clearEditorReturnAnchor();
          setResolved({ href: "/library", label: "Voltar à Biblioteca" });
        }
      })
      .catch(() => {
        if (active) setResolved({ href: rawOrigin, label: "Voltar ao capítulo" });
      });
    return () => { active = false; };
  }, [rawOrigin, fallbackHref]);

  return resolved;
}
