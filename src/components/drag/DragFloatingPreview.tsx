import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { GripVertical } from "lucide-react";

interface Props {
  active: boolean;
  title?: string;
  subtitle?: string;
}

export function DragFloatingPreview({ active, title, subtitle }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!active) {
      setPos(null);
      return;
    }
    const onMove = (event: PointerEvent) => {
      setPos({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [active]);

  if (!active || !pos || !title || typeof document === "undefined") return null;

  return createPortal(
    <div
      data-dnd-card="true"
      aria-hidden="true"
      style={{ transform: `translate3d(${pos.x + 14}px, ${pos.y + 12}px, 0)` }}
      className="pointer-events-none fixed left-0 top-0 z-[120] flex max-w-64 items-center gap-2 rounded-lg border border-primary bg-surface px-3 py-2 text-xs text-foreground shadow-lg"
    >
      <GripVertical size={14} className="shrink-0 text-primary" />
      <div className="min-w-0">
        <div className="truncate font-semibold">{title}</div>
        {subtitle && <div className="truncate text-[11px] text-primary">{subtitle}</div>}
      </div>
    </div>,
    document.body,
  );
}
