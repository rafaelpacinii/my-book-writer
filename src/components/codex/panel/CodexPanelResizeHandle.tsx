import { useEffect, useRef } from "react";
import styles from "./codexPanel.module.css";

interface Props {
  width: number;
  side?: "left" | "right";
  onLiveResize: (next: number) => void;
  onCommitResize: (next: number) => void;
  onResizingChange?: (resizing: boolean) => void;
}

export function CodexPanelResizeHandle({ width, side = "right", onLiveResize, onCommitResize, onResizingChange }: Props) {
  const startRef = useRef<{ x: number; w: number; last: number } | null>(null);
  const handleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !startRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      const origin = startRef.current.w;
      startRef.current = null;
      onLiveResize(origin);
      onResizingChange?.(false);
      handleRef.current?.focus();
    };
    window.addEventListener("keydown", cancelOnEscape, true);
    return () => window.removeEventListener("keydown", cancelOnEscape, true);
  }, [onLiveResize, onResizingChange]);

  const finishDrag = (el: HTMLDivElement, pointerId: number, commit: boolean) => {
    const current = startRef.current;
    startRef.current = null;
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
    onResizingChange?.(false);
    if (!current) return;
    if (commit) onCommitResize(current.last);
    else onLiveResize(current.w);
  };

  const growKey = side === "left" ? "ArrowRight" : "ArrowLeft";
  const shrinkKey = side === "left" ? "ArrowLeft" : "ArrowRight";

  return (
    <div ref={handleRef} role="separator" tabIndex={0} aria-orientation="vertical"
      aria-label="Redimensionar painel do Códice"
      aria-valuemin={320} aria-valuemax={384} aria-valuenow={width}
      className={`${styles.resizeHandle} ${side === "left" ? styles.resizeHandleLeft : ""}`}
      onPointerDown={(e) => {
        startRef.current = { x: e.clientX, w: width, last: width };
        onResizingChange?.(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!startRef.current) return;
        const delta = side === "left" ? e.clientX - startRef.current.x : startRef.current.x - e.clientX;
        const next = Math.min(384, Math.max(320, Math.round(startRef.current.w + delta)));
        startRef.current.last = next;
        onLiveResize(next);
      }}
      onPointerUp={(e) => finishDrag(e.currentTarget, e.pointerId, true)}
      onPointerCancel={(e) => finishDrag(e.currentTarget, e.pointerId, false)}
      onKeyDown={(e) => {
        if (e.key === growKey) { e.preventDefault(); onCommitResize(Math.min(384, width + 12)); }
        else if (e.key === shrinkKey) { e.preventDefault(); onCommitResize(Math.max(320, width - 12)); }
      }}
    />
  );
}
