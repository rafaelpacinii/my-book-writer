import { ChapterPlotCard } from "./ChapterPlotCard";
import { PLOT_STATUS_LABELS, PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";
import type { CodexEntity } from "@/types/codex";

interface Props {
  bookId: string;
  chapters: ChapterSummary[];
  byChapter: Map<string, ChapterPlotMetadata>;
  entityMap: Map<string, CodexEntity>;
  onEditPlot: (chapterId: string) => void;
  onStatusChange: (chapterId: string, status: ChapterPlotStatus) => void;
}

export function ChapterPlotBoard({ bookId, chapters, byChapter, entityMap, onEditPlot, onStatusChange }: Props) {
  return (
    <div aria-label="Quadro de trama" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {PLOT_STATUS_ORDER.map((status) => {
        const items = chapters.filter((ch) => (byChapter.get(ch.id)?.plot_status ?? "draft") === status);
        return (
          <section key={status} aria-label={PLOT_STATUS_LABELS[status]}
            className="flex min-h-[220px] flex-col gap-3 rounded-xl border border-border bg-background/60 p-3">
            <header className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {PLOT_STATUS_LABELS[status]}
              </h3>
              <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">
                {items.length}
              </span>
            </header>
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">Nenhum capítulo nesta etapa.</p>
            ) : items.map((chapter) => (
              <ChapterPlotCard
                key={chapter.id}
                bookId={bookId}
                chapter={chapter}
                meta={byChapter.get(chapter.id)}
                entityMap={entityMap}
                onEditPlot={() => onEditPlot(chapter.id)}
                onStatusChange={(next) => onStatusChange(chapter.id, next)}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}
