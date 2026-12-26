import { useSortable } from "@dnd-kit/react/sortable";
import { ChapterPlotCard } from "./ChapterPlotCard";
import type { ChapterPlotMetadata, ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";
import type { CodexEntity } from "@/types/codex";

interface Props {
  id: string;
  index: number;
  group: ChapterPlotStatus;
  heading: string;
  bookId: string;
  chapter: ChapterSummary;
  meta?: ChapterPlotMetadata;
  entityMap: Map<string, CodexEntity>;
  disabled: boolean;
  onEditPlot: () => void;
  onStatusChange: (status: ChapterPlotStatus) => void;
}

export function SortablePlotItem(p: Props) {
  const { ref, handleRef, isDragging } = useSortable({
    id: p.id,
    index: p.index,
    group: p.group,
    type: "item",
    accept: "item",
    disabled: p.disabled,
  });

  return (
    <div
      ref={ref}
      data-drag-id={p.id}
      data-dragging={isDragging || undefined}
      className="rounded-xl outline-primary data-[dragging=true]:opacity-35 data-[dragging=true]:outline-2 data-[dragging=true]:outline-dashed"
    >
      <ChapterPlotCard
        dragId={p.id}
        handleRef={handleRef}
        heading={p.heading}
        bookId={p.bookId}
        chapter={p.chapter}
        meta={p.meta}
        entityMap={p.entityMap}
        onEditPlot={p.onEditPlot}
        onStatusChange={p.onStatusChange}
      />
    </div>
  );
}
