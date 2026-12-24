import { BookOpen } from "lucide-react";
import { Link } from "react-router";
import { useEntityAppearances } from "@/hooks/useEntityAppearances";
import type { CodexScopeInput } from "@/types/codex";

const ROLE_LABELS = { pov: "POV", location: "Local", appearance: "Aparição" } as const;

export function EntityAppearancesCard({ scope, entityId }: { scope: CodexScopeInput; entityId: string }) {
  const appearances = useEntityAppearances(scope, entityId);
  if (appearances.length === 0) return null;

  return (
    <section aria-label="Aparições no manuscrito" className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-2">
        <BookOpen size={15} className="text-primary" aria-hidden="true" />
        <h2 className="text-sm font-bold text-foreground">Aparições no manuscrito</h2>
      </div>
      <ul className="flex flex-col gap-2">
        {appearances.map((item) => (
          <li key={`${item.chapter_id}-${item.link_role}`}>
            <Link
              to={`/books/editor?bookId=${encodeURIComponent(item.book_id)}&chapterId=${encodeURIComponent(item.chapter_id)}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs hover:border-primary"
            >
              <span className="truncate font-medium text-foreground">
                {item.book_title} · {item.chapter_title}
              </span>
              <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                {ROLE_LABELS[item.link_role]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
