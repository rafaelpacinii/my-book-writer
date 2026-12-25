import { useState } from "react";
import { List } from "lucide-react";
import { buttonStyles } from "@/components/ui/buttonStyles";
import { Button } from "@/components/ui/Button";
import { useLibraryCreateMenu } from "@/hooks/useLibraryCreateMenu";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";

export function CategoryJumpMenu({ editor }: { editor: CodexStructureEditor }) {
  const [query, setQuery] = useState("");
  const menu = useLibraryCreateMenu();
  if (editor.items.length < 2) return null;
  const term = query.trim().toLocaleLowerCase("pt-BR");
  const filtered = term
    ? editor.items.filter((item) => item.name.toLocaleLowerCase("pt-BR").includes(term))
    : editor.items;

  return (
    <div>
      <button ref={menu.triggerRef} type="button" className={`${buttonStyles("ghost")} min-h-8 gap-1.5 px-2.5 text-xs`}
        aria-label={`Todas as categorias (${editor.items.length})`} aria-expanded={menu.isOpen} popoverTarget={menu.id}>
        <List size={14} aria-hidden="true" /><span>Todas ({editor.items.length})</span>
      </button>
      <div ref={menu.popoverRef} id={menu.id} popover="auto" onToggle={menu.onToggle}
        className="library-create-menu w-64 p-2" role="group" aria-label="Índice de categorias">
        {editor.items.length > 6 && (
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            aria-label="Filtrar categorias" placeholder="Filtrar categoria…"
            className="mb-2 h-8 w-full rounded-md border border-control-border bg-background px-2 text-xs text-foreground" />
        )}
        <div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
          {filtered.map((category) => (
            <Button key={category.key} type="button" variant="ghost"
              className={`min-h-8 justify-between px-2.5 text-left text-xs ${editor.active?.key === category.key ? "bg-primary-soft font-bold text-primary" : ""}`}
              onClick={() => { editor.select(category.key); setQuery(""); menu.close(); }}>
              <span className="truncate">{category.name}</span>
              <span className="ml-2 shrink-0 text-[10px] text-muted">{category.fields.length}</span>
            </Button>
          ))}
          {filtered.length === 0 && <p className="px-2 py-2 text-xs text-muted">Nenhuma categoria encontrada.</p>}
        </div>
      </div>
    </div>
  );
}
