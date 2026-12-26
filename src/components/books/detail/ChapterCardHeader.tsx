import React from "react";
import { DragHandle } from "@/components/drag/DragHandle";
import type { DragHandleProps } from "@/hooks/drag/useDragSensor";
import { ChapterCardMenu } from "./ChapterCardMenu";

interface Props {
  chapterNumber: string;
  title: string;
  dragId?: string;
  handleRef?: (element: Element | null) => void;
  handle?: DragHandleProps;
  onRename: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export function ChapterCardHeader({
  chapterNumber,
  title,
  dragId,
  handleRef,
  handle,
  onRename,
  onMoveUp,
  onMoveDown,
  onDelete,
  canMoveUp,
  canMoveDown,
}: Props) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5 min-w-0 pr-2">
        <DragHandle label={`Arrastar ${title}`} binding={handle} dragId={dragId} buttonRef={handleRef} />
        <span title={chapterNumber} className="truncate text-xs font-semibold text-primary">
          {chapterNumber}
        </span>
      </div>
      <ChapterCardMenu
        onRename={onRename}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onDelete={onDelete}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
      />
    </div>
  );
}
