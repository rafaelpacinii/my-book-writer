import { useRef } from "react";
import styles from "./codexPanel.module.css";

interface Props {
  width: number;
  onResize: (next: number) => void;
}

export function CodexPanelResizeHandle({ width, onResize }: Props) {
  const startRef = useRef<{ x: number; w: number } | null>(null);

  return (
    <div role="separator" tabIndex={0} aria-orientation="vertical"
      aria-label="Redimensionar painel do Códice"
      aria-valuemin={320} aria-valuemax={384} aria-valuenow={width}
      className={styles.resizeHandle}
      onPointerDown={(e) => {
        startRef.current = { x: e.clientX, w: width };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!startRef.current) return;
        const delta = startRef.current.x - e.clientX;
        onResize(Math.min(384, Math.max(320, startRef.current.w + delta)));
      }}
      onPointerUp={(e) => {
        startRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); onResize(Math.min(384, width + 12)); }
        else if (e.key === "ArrowRight") { e.preventDefault(); onResize(Math.max(320, width - 12)); }
      }}
    />
  );
}
