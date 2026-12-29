import React from "react";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { useSortableListDnd } from "@/hooks/drag/useSortableListDnd";
import { labelChapters } from "@/components/books/detail/chapterLabels";
import { EditorSidebarCollapsed } from "./EditorSidebarCollapsed";
import { EditorSidebarHeader } from "./EditorSidebarHeader";
import { SortableSidebarItem } from "./SortableSidebarItem";
import { EditorSidebarItem } from "./EditorSidebarItem";
import { useEditorSidebarMotion } from "./useEditorSidebarMotion";
import type { EditorSidebarProps } from "./editorSidebarTypes";

export function EditorSidebar(p: EditorSidebarProps) {
  const dnd = useSortableListDnd(p.chapters, p.onReorderChapters);
  const { asideRef, expandButtonRef, motion } = useEditorSidebarMotion(p.isOpen);
  if (!motion.isMounted) {
    return <EditorSidebarCollapsed buttonRef={expandButtonRef} onToggleOpen={p.onToggleOpen} />;
  }

  const labeled = labelChapters(dnd.ordered);
  const activeEntry = dnd.activeId ? labeled.find((entry) => entry.chapter.id === dnd.activeId) : undefined;

  return (
    <aside ref={asideRef} onTransitionEnd={motion.onTransitionEnd} {...motion.panelAttrs}
      className="w-[244px] h-full shrink-0 border-r border-border bg-surface flex flex-col justify-between py-4 px-3 select-none">
      <div className="flex-1 flex flex-col min-h-0">
        <EditorSidebarHeader onToggleOpen={p.onToggleOpen} />
        <DragDropProvider key={dnd.resetKey} sensors={dndSensors} onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1" data-drag-active={Boolean(dnd.activeId) || undefined}>
            {labeled.map(({ chapter: chap, label }, index) => (
              <SortableSidebarItem
                key={chap.id} id={chap.id} index={index} badge={label} title={chap.title}
                isActive={chap.id === p.currentChapterId}
                onClick={() => p.onSelectChapter(chap.id)}
                onDeleteClick={p.onDeleteChapter ? () => p.onDeleteChapter?.(chap) : undefined}
              />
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
      <div className="pt-3 border-t border-border mt-2">
        <button type="button" data-motion="secondary" onClick={p.onNewChapterClick}
          className="w-full h-11 rounded-lg border border-control-border bg-surface hover:bg-surface-hover text-[13px] font-bold text-foreground flex items-center justify-center cursor-pointer">
          + Novo capítulo
        </button>
      </div>
    </aside>
  );
}
