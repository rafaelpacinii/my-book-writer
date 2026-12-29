import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { useSortableListDnd } from "@/hooks/drag/useSortableListDnd";
import { labelChapters } from "@/components/books/detail/chapterLabels";
import { SortableSidebarItem } from "../SortableSidebarItem";
import { EditorSidebarItem } from "../EditorSidebarItem";
import type { ChapterSummary } from "@/types/chapter";

interface Props {
  chapters: ChapterSummary[];
  currentChapterId: string;
  onSelectChapter: (chapterId: string) => void;
  onDeleteChapter?: (chapter: ChapterSummary) => void;
  onNewChapterClick: () => void;
  onReorderChapters: (sourceIndex: number, targetIndex: number) => Promise<void | boolean>;
}

export function ChaptersTabPanel(p: Props) {
  const dnd = useSortableListDnd(p.chapters, p.onReorderChapters);
  const labeled = labelChapters(dnd.ordered);
  const activeEntry = dnd.activeId ? labeled.find((entry) => entry.chapter.id === dnd.activeId) : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between p-3 select-none">
      <div className="flex min-h-0 flex-1 flex-col">
        <DragDropProvider key={dnd.resetKey} sensors={dndSensors}
          onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1" data-drag-active={Boolean(dnd.activeId) || undefined}>
            {labeled.map(({ chapter: chap, label }, index) => (
              <SortableSidebarItem key={chap.id} id={chap.id} index={index} badge={label} title={chap.title}
                isActive={chap.id === p.currentChapterId}
                onClick={() => p.onSelectChapter(chap.id)}
                onDeleteClick={p.onDeleteChapter ? () => p.onDeleteChapter?.(chap) : undefined} />
            ))}
          </div>
          <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(.16, 1, .3, 1)" }}>
            {activeEntry ? (
              <div data-dnd-card="true" className="pointer-events-none rounded-lg bg-surface">
                <EditorSidebarItem badge={activeEntry.label} title={activeEntry.chapter.title}
                  isActive={activeEntry.chapter.id === p.currentChapterId} onClick={() => {}} />
              </div>
            ) : null}
          </DragOverlay>
        </DragDropProvider>
        <p aria-live="polite" aria-atomic="true" className={dnd.message.startsWith("Não foi") ? "text-xs text-danger" : "sr-only"}>
          {dnd.message}
        </p>
      </div>
      <div className="mt-2 border-t border-border pt-3">
        <button type="button" data-motion="secondary" onClick={p.onNewChapterClick}
          className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-control-border bg-surface text-[13px] font-bold text-foreground hover:bg-surface-hover">
          + Novo capítulo
        </button>
      </div>
    </div>
  );
}
