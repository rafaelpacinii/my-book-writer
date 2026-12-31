import { useBooks } from "@/hooks/useBooks";
import { useSeries } from "@/hooks/useSeries";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepLinks({ flow }: { flow: CodexDraftFlow }) {
  const { books } = useBooks(flow.profileId || undefined);
  const { series } = useSeries(flow.profileId || undefined);
  const scopeBookId = flow.scope?.book_id ?? null;
  const scopeSeriesId = flow.scope?.series_id ?? null;
  const scopeUniverseId = flow.scope?.universe_id ?? null;

  const eligibleBooks = books.filter((b) =>
    scopeUniverseId ? b.universe_id === scopeUniverseId : scopeSeriesId ? b.series_id === scopeSeriesId : b.id === scopeBookId);
  const eligibleSeries = series.filter((s) => scopeUniverseId ? s.universe_id === scopeUniverseId : s.id === scopeSeriesId);

  const hasLink = (targetKind: "book" | "series", targetId: string) =>
    flow.payload.work_links.some((l) => l.target_kind === targetKind && l.target_id === targetId);
  const toggleLink = (targetKind: "book" | "series", targetId: string) => {
    flow.setPayload((prev) => ({
      ...prev,
      work_links: hasLink(targetKind, targetId)
        ? prev.work_links.filter((l) => !(l.target_kind === targetKind && l.target_id === targetId))
        : [...prev.work_links, { target_kind: targetKind, target_id: targetId }],
    }));
  };

  return (
    <section aria-label="Vínculos" className="flex flex-col gap-5">
      <div>
        <h2 className={styles.panelTitle}>Vínculos com obras <span className="font-sans text-xs font-normal text-muted">· Complemento opcional</span></h2>
        <p className="mt-1 text-xs text-muted">Associe esta ficha às obras onde ela aparece ou é relevante.</p>
      </div>
      {eligibleBooks.length === 0 && eligibleSeries.length === 0 ? (
        <p className="text-xs text-muted">Nenhuma obra vinculada a este contexto ainda.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {eligibleSeries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {eligibleSeries.map((item) => (
                <button key={item.id} type="button" aria-pressed={hasLink("series", item.id)}
                  onClick={() => toggleLink("series", item.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs ${hasLink("series", item.id)
                    ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-background text-foreground"}`}>
                  Série · {item.name}
                </button>
              ))}
            </div>
          )}
          {eligibleBooks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {eligibleBooks.map((item) => (
                <button key={item.id} type="button" aria-pressed={hasLink("book", item.id)}
                  onClick={() => toggleLink("book", item.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs ${hasLink("book", item.id)
                    ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-background text-foreground"}`}>
                  Livro · {item.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
