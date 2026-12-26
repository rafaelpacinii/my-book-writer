import { useRef } from "react";
import { useDragSensor } from "./useDragSensor";
import type { DragIntent } from "./intent";
import { PLOT_STATUS_LABELS, PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";

export function useStageDrag(
  bookId: string,
  chapters: ChapterSummary[],
  metadata: Map<string, ChapterPlotMetadata>,
  disabled: boolean,
  save: (id: string, status: ChapterPlotStatus) => Promise<boolean>,
) {
  const board = useRef<HTMLDivElement>(null);
  const original = useRef<ChapterPlotStatus | null>(null);
  const statusFor = (id: string) => metadata.get(id)?.plot_status ?? "draft";
  const valid = (id: string) => chapters.some(chapter => chapter.id === id);
  const intentFor = (id: string, to: ChapterPlotStatus): DragIntent | null =>
    !original.current || to === original.current ? null : { id, from: original.current, to, kind: "stage", anchor: null, side: "after" };
  const stage = (id: string | undefined) => PLOT_STATUS_ORDER.find(status => status === id);

  const drag = useDragSensor({
    disabled,
    begin(id) {
      original.current = statusFor(id);
      return valid(id);
    },
    pick(id, { x, y }) {
      const target = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-plot-drop]");
      const to = stage(target?.dataset.plotDrop);
      return target && board.current?.contains(target) && to ? intentFor(id, to) : null;
    },
    step(id, current, direction) {
      const index = PLOT_STATUS_ORDER.indexOf(stage(current?.to) ?? statusFor(id));
      const next = PLOT_STATUS_ORDER[index + direction];
      return next ? intentFor(id, next) : current;
    },
    describe(intent) {
      const target = stage(intent.to);
      return target ? `Mover para ${PLOT_STATUS_LABELS[target]}.` : "";
    },
    async commit(intent) {
      const target = stage(intent.to);
      if (!target || !valid(intent.id) || intent.from !== statusFor(intent.id) || !board.current?.isConnected) return false;
      return save(intent.id, target);
    },
  });
  return {
    ...drag,
    board: { ref: board, "data-drag-active": Boolean(drag.state) || undefined, "data-plot-book": bookId },
    target: (status: ChapterPlotStatus) => ({
      "data-plot-drop": status,
      "data-drop-ready": Boolean(drag.state) && original.current !== status || undefined,
      "data-drop-active": drag.state?.intent?.to === status || undefined,
    }),
  };
}
