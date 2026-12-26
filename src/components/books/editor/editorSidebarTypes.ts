import type { DragHandleProps } from "@/hooks/drag/useDragSensor";
import type { ChapterSummary } from "@/types/chapter";

export interface EditorSidebarProps {
  chapters: ChapterSummary[];
  currentChapterId: string;
  isOpen: boolean;
  onToggleOpen: () => void;
  onSelectChapter: (id: string) => void;
  onDeleteChapter?: (chapter: ChapterSummary) => void;
  onNewChapterClick: () => void;
  onReorderChapters: (sourceIndex: number, targetIndex: number) => Promise<void | boolean>;
}

export interface EditorSidebarItemProps {
  badge: string;
  title: string;
  isActive: boolean;
  dragId?: string;
  handleRef?: (element: Element | null) => void;
  item?: { "data-drag-id": string; "data-dragging": boolean | undefined };
  handle?: DragHandleProps;
  onClick: () => void;
  onDeleteClick?: () => void;
}
