import { useEffect, useState } from "react";
import { getBookById } from "@/lib/api/books";
import { getChapterById } from "@/lib/api/chapters";
import { clearEditorReturnAnchor } from "@/lib/codex/handoff";

export function useCodexBackTarget(
  rawOrigin: string | null,
  fallbackHref: string,
): { href: string; label: string } {
  const [resolved, setResolved] = useState<{ href: string; label: string }>({
    href: rawOrigin ?? fallbackHref,
    label: (rawOrigin ?? fallbackHref).includes("/books/editor") ? "Voltar ao capítulo" : "Voltar ao projeto",
  });

  useEffect(() => {
    if (!rawOrigin || !rawOrigin.startsWith("/books/editor")) {
      setResolved({ href: rawOrigin ?? fallbackHref, label: "Voltar ao projeto" });
      return;
    }
    let active = true;
    const params = new URLSearchParams(rawOrigin.split("?")[1] ?? "");
    const bookId = params.get("bookId") ?? "";
    const chapterId = params.get("chapterId") ?? "";
    if (!bookId || !chapterId) {
      clearEditorReturnAnchor();
      setResolved({ href: fallbackHref, label: "Voltar ao projeto" });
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
