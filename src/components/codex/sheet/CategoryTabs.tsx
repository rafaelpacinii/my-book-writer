import { useMemo } from "react";
import { DragDropProvider } from "@dnd-kit/react";
import { dndSensors } from "@/hooks/drag/dndSensors";
import { useSortableListDnd } from "@/hooks/drag/useSortableListDnd";
import { CategoryJumpMenu } from "@/components/codex/sheet/CategoryJumpMenu";
import { SortableCategoryTab } from "@/components/codex/sheet/SortableCategoryTab";
import type { useCodexCategoryTabs } from "@/hooks/useCodexCategoryTabs";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import type { DraftCategory } from "@/types/codexEditing";

interface Props {
  editor: CodexStructureEditor;
  tabs: ReturnType<typeof useCodexCategoryTabs>;
  visibleItems?: DraftCategory[];
  editing?: boolean;
  hiddenEmptyCount?: number;
  showEmpty?: boolean;
  onToggleEmpty?: () => void;
}

export function CategoryTabs({ editor, tabs, visibleItems, editing = false, hiddenEmptyCount = 0, showEmpty = false, onToggleEmpty }: Props) {
  const list = visibleItems ?? editor.items;
  const keyed = useMemo(() => list.map((c) => ({ ...c, id: c.key })), [list]);
  const dnd = useSortableListDnd(keyed, async (from, to) => editor.reorderCategories(from, to));
  if (!list.length && hiddenEmptyCount === 0) return null;

  const canDrag = editing && !editor.readOnly;
  const tabRow = canDrag ? (
    <DragDropProvider key={dnd.resetKey} sensors={dndSensors} onDragStart={dnd.onDragStart} onDragOver={dnd.onDragOver} onDragEnd={dnd.onDragEnd}>
      <div ref={tabs.ref} onKeyDown={tabs.onKeyDown} role="tablist" aria-label="Categorias da ficha"
        className="library-type-filter w-fit max-w-full overflow-x-auto" data-drag-active={Boolean(dnd.activeId) || undefined}>
        {dnd.ordered.map((category, index) => (
          <SortableCategoryTab key={category.key} category={category} index={index}
            selected={editor.active?.key === category.key} tabId={`${tabs.id}-${category.key}`}
            panelId={`${tabs.id}-panel`} onSelect={() => editor.select(category.key)} />
        ))}
      </div>
      {dnd.message && <p role="status" className="sr-only">{dnd.message}</p>}
    </DragDropProvider>
  ) : (
    <div ref={tabs.ref} onKeyDown={tabs.onKeyDown} role="tablist" aria-label="Categorias da ficha"
      className="library-type-filter w-fit max-w-full overflow-x-auto">
      {list.map((category) => (
        <button key={category.key} id={`${tabs.id}-${category.key}`} type="button" data-motion="tab" role="tab"
          aria-selected={editor.active?.key === category.key} aria-controls={`${tabs.id}-panel`}
          tabIndex={editor.active?.key === category.key ? 0 : -1} onClick={() => editor.select(category.key)} title={category.name}>
          <span className="max-w-44 truncate">{category.name}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      {tabRow}
      {hiddenEmptyCount > 0 && onToggleEmpty && (
        <button type="button" data-motion="link" onClick={onToggleEmpty}
          className="shrink-0 text-xs font-medium text-muted hover:text-primary">
          {showEmpty ? "Ocultar categorias vazias" : `Categorias vazias (${hiddenEmptyCount})`}
        </button>
      )}
      {editor.items.length > 6 && <CategoryJumpMenu editor={editor} />}
    </div>
  );
}
