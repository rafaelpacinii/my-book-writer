import React from "react";
import { Trash2 } from "lucide-react";
import { DragHandle } from "@/components/drag/DragHandle";
import type { EditorSidebarItemProps } from "./editorSidebarTypes";

export function EditorSidebarItem(props: EditorSidebarItemProps) {
  const { badge, title, isActive, onClick, onDeleteClick, item, handle, dragId, handleRef } = props;

  return (
    <div {...item} className="rounded-lg outline-primary data-[dragging=true]:outline-2">
      <div data-motion="card" onClick={onClick}
        className={`group relative w-full h-16 rounded-lg px-3 py-2 flex items-center gap-2 text-left
          transition-[color,background-color,border-color,box-shadow] duration-[var(--motion-fast)] ease-[var(--motion-ease)] cursor-pointer border border-transparent ${isActive
          ? "bg-primary-soft shadow-2xs" : "bg-transparent hover:bg-surface-hover"}`}>
        <DragHandle label={`Arrastar ${title || "capítulo sem título"}`} binding={handle} dragId={dragId} buttonRef={handleRef} />

        <div className="flex-1 min-w-0 flex flex-col justify-center">
          {badge ? (
            <span className={`text-[11px] font-bold truncate ${isActive ? "text-primary" : "text-muted"}`}>
              {badge}
            </span>
          ) : null}
          <span className={`text-xs truncate ${badge ? "mt-0.5" : ""} ${isActive ? "text-primary font-bold" : "text-foreground font-normal"}`}>
            {title || "Sem título"}
          </span>
        </div>

        {onDeleteClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteClick();
            }}
            className="opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto p-1.5 rounded-md text-muted hover:text-danger hover:bg-danger-soft transition-colors duration-150 cursor-pointer shrink-0"
            title="Excluir capítulo"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
