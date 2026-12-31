import { useEffect, useMemo, useRef, useState } from "react";
import { move } from "@dnd-kit/helpers";
import type { DragDropEventHandlers } from "@dnd-kit/react";
import { arraysEqual, restoreHandleFocus, setBodyDragActive } from "@/hooks/drag/dndSensors";

export function useSortableListDnd<T extends { id: string }>(
  items: T[],
  onReorder: (sourceIndex: number, targetIndex: number) => Promise<void | boolean>,
) {
  const confirmedIds = useMemo(() => items.map((item) => item.id), [items]);
  const [ids, setIds] = useState<string[]>(confirmedIds);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [message, setMessage] = useState("");
  const originRef = useRef<{ id: string; index: number } | null>(null);
  const focusPendingRef = useRef<string | null>(null);
  const idsRef = useRef<string[]>(ids);
  idsRef.current = ids;

  useEffect(() => {
    if (!activeId) {
      setIds((current) => (arraysEqual(current, confirmedIds) ? current : confirmedIds));
    }
  }, [confirmedIds, activeId]);

  useEffect(() => {
    const id = focusPendingRef.current;
    if (!id) return;
    focusPendingRef.current = null;
    restoreHandleFocus(id);
  }, [resetKey]);

  useEffect(() => () => setBodyDragActive(false), []);

  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const ordered = useMemo(
    () => ids.flatMap((id) => {
      const found = byId.get(id);
      return found ? [found] : [];
    }),
    [ids, byId],
  );

  const onDragStart: DragDropEventHandlers["onDragStart"] = (event) => {
    const id = String(event.operation.source?.id ?? "");
    const index = idsRef.current.indexOf(id);
    if (!id || index === -1) return;
    originRef.current = { id, index };
    setActiveId(id);
    setBodyDragActive(true);
    setMessage("Use as setas para mover, Espaço ou Enter para confirmar e Escape para cancelar.");
  };

  const onDragOver: DragDropEventHandlers["onDragOver"] = (event) => {
    if (!originRef.current) return;
    const next = move(idsRef.current, event);
    if (arraysEqual(next, idsRef.current)) return;
    idsRef.current = next;
    setIds(next);
  };

  const onDragEnd: DragDropEventHandlers["onDragEnd"] = async (event) => {
    setBodyDragActive(false);
    const origin = originRef.current;
    originRef.current = null;
    const nextIds = event.canceled ? idsRef.current : move(idsRef.current, event);
    idsRef.current = nextIds;
    setActiveId(null);
    if (!origin) return;
    if (event.canceled) {
      idsRef.current = confirmedIds;
      setIds(confirmedIds);
      focusPendingRef.current = origin.id;
      setResetKey((k) => k + 1);
      setMessage("Movimento cancelado.");
      return;
    }
    const targetIndex = nextIds.indexOf(origin.id);
    if (targetIndex === -1 || arraysEqual(nextIds, confirmedIds) || targetIndex === origin.index) {
      idsRef.current = confirmedIds;
      setIds(confirmedIds);
      setMessage("Sem alteração.");
      restoreHandleFocus(origin.id);
      return;
    }
    try {
      const ok = await onReorder(origin.index, targetIndex);
      if (ok === false) {
        idsRef.current = confirmedIds;
        setIds(confirmedIds);
        focusPendingRef.current = origin.id;
        setResetKey((k) => k + 1);
        setMessage("Não foi possível mover. Pegue a alça para tentar novamente.");
        return;
      } else {
        setMessage(`Posição ${targetIndex + 1} de ${nextIds.length}.`);
      }
    } catch {
      idsRef.current = confirmedIds;
      setIds(confirmedIds);
      focusPendingRef.current = origin.id;
      setResetKey((k) => k + 1);
      setMessage("Não foi possível mover. Pegue a alça para tentar novamente.");
      return;
    }
    restoreHandleFocus(origin.id);
  };

  return { ordered, activeId, resetKey, message, onDragStart, onDragOver, onDragEnd };
}
