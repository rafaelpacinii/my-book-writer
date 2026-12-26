import { useStageDrag } from "@/hooks/drag/useStageDrag";
import { labelChapters } from "./chapterLabels";
import styles from "./book.module.css";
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
  onDragStatus: (chapterId: string, status: ChapterPlotStatus) => Promise<boolean>;
  disabled: boolean;
}

export function ChapterPlotBoard({ bookId, chapters, byChapter, entityMap, onEditPlot, onStatusChange, onDragStatus, disabled }: Props) {
  const labeled = labelChapters(chapters);
  const drag = useStageDrag(bookId, chapters, byChapter, disabled, onDragStatus);
  return (
    <>
      <div aria-label="Quadro de trama" className={styles.board} {...drag.board}>
        {PLOT_STATUS_ORDER.map((status) => {
          const items = labeled.filter(({ chapter }) => (byChapter.get(chapter.id)?.plot_status ?? "draft") === status);
          return (
            <section key={status} aria-label={PLOT_STATUS_LABELS[status]}
              className="min-h-24 min-w-0 rounded-md outline-primary data-[drop-ready=true]:bg-primary-soft/30 data-[drop-active=true]:outline-2"
              {...drag.target(status)}>
              <header className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  {PLOT_STATUS_LABELS[status]}
                </h3>
                <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {items.length}
                </span>
              </header>
              <div className="mt-3 flex flex-col gap-3">
                {items.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted">Nenhum capítulo nesta etapa.</p>
                ) : items.map(({ chapter, heading }) => (
                  <div key={chapter.id} {...drag.item(chapter.id)} className="rounded-lg outline-primary data-[dragging=true]:outline-2">
                    <ChapterPlotCard
                      handle={drag.handle(chapter.id)}
                      heading={heading}
                      bookId={bookId}
                      chapter={chapter}
                      meta={byChapter.get(chapter.id)}
                      entityMap={entityMap}
                      onEditPlot={() => onEditPlot(chapter.id)}
                      onStatusChange={(next) => onStatusChange(chapter.id, next)}
                    />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <p role="status" className="sr-only">{drag.message}</p>
    </>
  );
}
