import { CategoryJumpMenu } from "@/components/codex/sheet/CategoryJumpMenu";
import type { useCodexCategoryTabs } from "@/hooks/useCodexCategoryTabs";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";

export function CategoryTabs({ editor, tabs }: { editor: CodexStructureEditor; tabs: ReturnType<typeof useCodexCategoryTabs> }) {
  if (!editor.items.length) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      <div ref={tabs.ref} onKeyDown={tabs.onKeyDown} role="tablist" aria-label="Categorias da ficha"
        className="library-type-filter min-w-0 flex-1 overflow-x-auto">
        {editor.items.map((category) => (
          <button key={category.key} id={`${tabs.id}-${category.key}`} type="button" data-motion="tab" role="tab"
            aria-selected={editor.active?.key === category.key} aria-controls={`${tabs.id}-panel`}
            tabIndex={editor.active?.key === category.key ? 0 : -1} onClick={() => editor.select(category.key)} title={category.name}>
            <span className="max-w-44 truncate">{category.name}</span>
          </button>
        ))}
      </div>
      {editor.items.length > 6 && <CategoryJumpMenu editor={editor} />}
    </div>
  );
}
