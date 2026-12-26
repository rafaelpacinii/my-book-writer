import { GripVertical } from "lucide-react";
import type { DragHandleProps } from "@/hooks/drag/useDragSensor";

export function DragHandle({ label, binding, disabled, className = "" }: {
  label: string;
  binding: DragHandleProps;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type="button" data-motion="handle" aria-label={label} disabled={disabled}
      className={`inline-flex size-7 shrink-0 touch-none items-center justify-center rounded text-muted
        enabled:cursor-grab enabled:active:cursor-grabbing enabled:hover:text-foreground
        focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${className}`}
      {...binding}>
      <GripVertical size={16} aria-hidden="true" />
    </button>
  );
}
