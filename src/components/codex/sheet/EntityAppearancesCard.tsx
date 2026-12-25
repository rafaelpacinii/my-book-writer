import { BookOpen, RefreshCw } from "lucide-react";
import { Link } from "react-router";
import type { EntityAppearancesState } from "@/hooks/useEntityAppearances";

const ROLE_LABELS = { pov: "POV", location: "Local", appearance: "Aparição" } as const;

export function EntityAppearancesCard({ state }: { state: EntityAppearancesState }) {
  return (
    <section aria-label="Aparições no manuscrito" className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen size={15} className="text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-foreground">Manuscrito</h2>
        </div>
        {!state.isLoading && !state.error && (
          <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">{state.items.length}</span>
        )}
      </div>
      {state.isLoading && <p role="status" className="text-xs text-muted">Carregando aparições…</p>}
      {!state.isLoading && state.error && (
        <div role="alert" className="flex flex-col gap-2 rounded-lg bg-danger-soft p-3 text-xs text-danger">
          <span>{state.error}</span>
          <button type="button" onClick={state.retry}
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-danger/40 bg-surface px-2.5 py-1 font-semibold text-foreground hover:border-danger">
            <RefreshCw size={12} aria-hidden="true" />Tentar novamente
          </button>
        </div>
      )}
      {!state.isLoading && !state.error && state.items.length === 0 && (
        <p className="text-xs text-muted">Nenhuma aparição vinculada aos capítulos.</p>
      )}
      {!state.isLoading && !state.error && state.items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {state.items.map((item) => (
            <li key={`${item.chapter_id}-${item.link_role}`}>
              <Link to={`/books/editor?bookId=${encodeURIComponent(item.book_id)}&chapterId=${encodeURIComponent(item.chapter_id)}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs hover:border-primary">
                <span className="truncate font-medium text-foreground">{item.book_title} · {item.chapter_title}</span>
                <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                  {ROLE_LABELS[item.link_role]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
