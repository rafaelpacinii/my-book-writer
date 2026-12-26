import { useEffect, useMemo, useRef, useState } from "react";
import { move } from "@dnd-kit/helpers";
import type { DragDropEventHandlers } from "@dnd-kit/react";
import { restoreHandleFocus, setBodyDragActive } from "@/hooks/drag/dndSensors";
import { PLOT_STATUS_LABELS, PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";

type ColumnsMap = Record<ChapterPlotStatus, string[]>;

function buildColumns(chapters: ChapterSummary[], byChapter: Map<string, ChapterPlotMetadata>): ColumnsMap {
  const map: ColumnsMap = { idea: [], draft: [], revised: [], final: [] };
  for (const ch of chapters) {
    const status = byChapter.get(ch.id)?.plot_status ?? "draft";
    map[status].push(ch.id);
  }
  return map;
}

function findColumn(columns: ColumnsMap, id: string): ChapterPlotStatus | null {
  for (const status of PLOT_STATUS_ORDER) {
    if (columns[status].includes(id)) return status;
  }
  return null;
}

export function restoreSelectFocus(title: string) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const selector = `select[aria-label="${`Status de ${title}`.replace(/"/g, '\\"')}"]`;
      document.querySelector<HTMLSelectElement>(selector)?.focus({ preventScroll: true });
    });
  });
}

export function usePlotBoardDnd(
  chapters: ChapterSummary[],
  byChapter: Map<string, ChapterPlotMetadata>,
  disabled: boolean,
  onDragStatus: (chapterId: string, status: ChapterPlotStatus) => Promise<boolean>,
) {
  const confirmed = useMemo(() => buildColumns(chapters, byChapter), [chapters, byChapter]);
  const [columns, setColumns] = useState<ColumnsMap>(confirmed);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [message, setMessage] = useState("");
  const originRef = useRef<{ id: string; status: ChapterPlotStatus } | null>(null);
  const focusPendingRef = useRef<string | null>(null);
  const columnsRef = useRef<ColumnsMap>(columns);
  columnsRef.current = columns;

  useEffect(() => {
    if (!activeId) setColumns(confirmed);
  }, [confirmed, activeId]);

  useEffect(() => {
    const id = focusPendingRef.current;
    if (!id) return;
    focusPendingRef.current = null;
    restoreHandleFocus(id);
  }, [resetKey]);

  useEffect(() => () => setBodyDragActive(false), []);

  const onDragStart: DragDropEventHandlers["onDragStart"] = (event) => {
    if (disabled) return;
    const id = String(event.operation.source?.id ?? "");
    const status = findColumn(columnsRef.current, id);
    if (!id || !status) return;
    originRef.current = { id, status };
    setActiveId(id);
    setBodyDragActive(true);
    setMessage("Use as setas para mover, Espaço ou Enter para confirmar e Escape para cancelar.");
  };

  const onDragOver: DragDropEventHandlers["onDragOver"] = (event) => {
    if (disabled || !originRef.current) return;
    const next = move(columnsRef.current, event);
    columnsRef.current = next;
    setColumns(next);
  };

  const onDragEnd: DragDropEventHandlers["onDragEnd"] = async (event) => {
    setBodyDragActive(false);
    const origin = originRef.current;
    originRef.current = null;
    const finalColumns = event.canceled ? columnsRef.current : move(columnsRef.current, event);
    columnsRef.current = finalColumns;
    setActiveId(null);
    if (!origin) return;
    if (event.canceled || disabled) {
      columnsRef.current = confirmed;
      setColumns(confirmed);
      focusPendingRef.current = origin.id;
      setResetKey((k) => k + 1);
      setMessage("Movimento cancelado.");
      return;
    }
    const destination = findColumn(finalColumns, origin.id);
    if (!destination || destination === origin.status) {
      columnsRef.current = confirmed;
      setColumns(confirmed);
      setMessage("Sem alteração.");
      restoreHandleFocus(origin.id);
      return;
    }
    const ok = await onDragStatus(origin.id, destination);
    if (ok) {
      setMessage(`Movido para ${PLOT_STATUS_LABELS[destination]}.`);
    } else {
      columnsRef.current = confirmed;
      setColumns(confirmed);
      focusPendingRef.current = origin.id;
      setResetKey((k) => k + 1);
      setMessage("Não foi possível mover. Pegue a alça para tentar novamente.");
      return;
    }
    restoreHandleFocus(origin.id);
  };

  return {
    columns,
    activeId,
    resetKey,
    originStatus: originRef.current?.status ?? null,
    message,
    onDragStart,
    onDragOver,
    onDragEnd,
  };
}
