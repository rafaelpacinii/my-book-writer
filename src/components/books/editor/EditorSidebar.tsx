import React from "react";
import { useChapterOrder } from "@/hooks/drag/useChapterOrder";
import { labelChapters } from "@/components/books/detail/chapterLabels";
import { EditorSidebarCollapsed } from "./EditorSidebarCollapsed";
import { EditorSidebarHeader } from "./EditorSidebarHeader";
import { EditorSidebarItem } from "./EditorSidebarItem";
import type { EditorSidebarProps } from "./editorSidebarTypes";

export function EditorSidebar(p: EditorSidebarProps) {
  const dnd = useChapterOrder("editor", p.chapters, "list", p.onReorderChapters);
  if (!p.isOpen) return <EditorSidebarCollapsed onToggleOpen={p.onToggleOpen} />;

  return (
    <aside className="w-[244px] h-full shrink-0 border-r border-border bg-surface flex flex-col justify-between py-4 px-3 select-none">
      <div className="flex-1 flex flex-col min-h-0">
        <EditorSidebarHeader onToggleOpen={p.onToggleOpen} />
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1" {...dnd.scope}>
          {labelChapters(dnd.chapters).map(({ chapter: chap, label }) => (
              <EditorSidebarItem
                key={chap.id}
                badge={label}
                title={chap.title}
                isActive={chap.id === p.currentChapterId}
                item={dnd.item(chap.id)}
                handle={dnd.handle(chap.id)}
                onClick={() => p.onSelectChapter(chap.id)}
                onDeleteClick={p.onDeleteChapter ? () => p.onDeleteChapter?.(chap) : undefined}
              />
          ))}
        </div>
        <p aria-live="polite" aria-atomic="true" className={dnd.message.startsWith("Não foi") ? "text-xs text-danger" : "sr-only"}>
          {dnd.message}
        </p>
      </div>
      <div className="pt-3 border-t border-border mt-2">
        <button
          type="button"
          onClick={p.onNewChapterClick}
          className="w-full h-11 rounded-lg border border-control-border bg-surface hover:bg-surface-hover text-[13px] font-bold text-foreground flex items-center justify-center transition-colors cursor-pointer"
        >
          + Novo capítulo
        </button>
      </div>
    </aside>
  );
}
