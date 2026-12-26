import type { DragHandleProps } from "@/hooks/drag/useDragSensor";
import type { ChapterSummary } from "@/types/chapter";

export interface ChapterCardProps {
  chapter: ChapterSummary;
  bookId: string;
  index: number;
  label: string;
  totalChapters: number;
  onRename: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  dragId?: string;
  handleRef?: (element: Element | null) => void;
  item?: { "data-drag-id": string; "data-dragging": boolean | undefined };
  handle?: DragHandleProps;
}
