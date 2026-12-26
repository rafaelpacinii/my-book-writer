import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { restoreSelectFocus, usePlotBoardDnd } from "@/hooks/drag/usePlotBoardDnd";
import { labelChapters } from "./chapterLabels";
import { SortablePlotColumn } from "./SortablePlotColumn";
import { SortablePlotItem } from "./SortablePlotItem";
import { ChapterPlotCard } from "./ChapterPlotCard";
import { PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";
import type { CodexEntity } from "@/types/codex";
import styles from "./book.module.css";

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
  const labeledById = new Map(labelChapters(chapters).map((entry) => [entry.chapter.id, entry]));
  const dnd = usePlotBoardDnd(chapters, byChapter, disabled, onDragStatus);
  const activeEntry = dnd.activeId ? labeledById.get(dnd.activeId) : undefined;
  const changeStatus = (id: string, title: string, next: ChapterPlotStatus) => {
    onStatusChange(id, next);
    restoreSelectFocus(title);
  };

  return (
    <DragDropProvider key={dnd.resetKey} sensors={dndSensors} onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
      <div aria-label="Quadro de trama" data-drag-active={Boolean(dnd.activeId) || undefined} data-plot-book={bookId} className={styles.board}>
        {PLOT_STATUS_ORDER.map((status) => {
          const itemIds = dnd.columns[status];
          return (
            <SortablePlotColumn key={status} status={status} count={itemIds.length} dragActive={Boolean(dnd.activeId)}
              isProjectedTarget={Boolean(dnd.activeId && status !== dnd.originStatus && itemIds.includes(dnd.activeId))}>
              {itemIds.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted">Nenhum capítulo nesta etapa.</p>
              ) : itemIds.map((id, index) => {
                const entry = labeledById.get(id);
                if (!entry) return null;
                return (
                  <SortablePlotItem key={id} id={id} index={index} group={status} heading={entry.heading}
                    bookId={bookId} chapter={entry.chapter} meta={byChapter.get(id)} entityMap={entityMap}
                    disabled={disabled} onEditPlot={() => onEditPlot(id)}
                    onStatusChange={(next) => changeStatus(id, entry.chapter.title, next)} />
                );
              })}
            </SortablePlotColumn>
          );
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(.16, 1, .3, 1)" }}>
        {activeEntry ? (
          <div data-dnd-card="true" className="pointer-events-none rounded-xl">
            <ChapterPlotCard heading={activeEntry.heading} bookId={bookId} chapter={activeEntry.chapter}
              meta={byChapter.get(activeEntry.chapter.id)} entityMap={entityMap}
              onEditPlot={() => {}} onStatusChange={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
      <p role="status" className="sr-only">{dnd.message}</p>
    </DragDropProvider>
  );
}
