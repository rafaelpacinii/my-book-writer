import type { ReactNode } from "react";
import { CollisionPriority } from "@dnd-kit/abstract";
import { useDroppable } from "@dnd-kit/react";
import { PLOT_STATUS_LABELS, type ChapterPlotStatus } from "@/types/worldbuilding";

interface Props {
  status: ChapterPlotStatus;
  count: number;
  dragActive: boolean;
  isProjectedTarget: boolean;
  children: ReactNode;
}

export function SortablePlotColumn({ status, count, dragActive, isProjectedTarget, children }: Props) {
  const { ref, isDropTarget } = useDroppable({
    id: status,
    type: "column",
    accept: "item",
    collisionPriority: CollisionPriority.Low,
  });

  return (
    <section
      ref={ref}
      aria-label={PLOT_STATUS_LABELS[status]}
      data-plot-drop={status}
      data-drop-ready={dragActive || undefined}
      data-drop-active={(isDropTarget || isProjectedTarget) || undefined}
      className="min-h-32 min-w-0 rounded-lg border border-transparent p-2 transition-[background-color,border-color] duration-[var(--motion-fast)] data-[drop-ready=true]:bg-primary-soft/25 data-[drop-active=true]:border-primary data-[drop-active=true]:bg-primary-soft/55"
    >
      <header className="flex items-center justify-between border-b border-border pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
          {PLOT_STATUS_LABELS[status]}
        </h3>
        <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">
          {count}
        </span>
      </header>
      <div className="mt-3 flex min-h-20 flex-col gap-3">
        {children}
      </div>
    </section>
  );
}
