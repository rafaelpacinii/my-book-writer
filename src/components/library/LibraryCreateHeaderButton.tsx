import { Plus } from "lucide-react";
import { LibraryCreateOptions } from "@/components/library/LibraryCreateOptions";
import { useLibraryCreateMenu } from "@/hooks/useLibraryCreateMenu";
import type { useLibrary } from "@/hooks/useLibrary";

export function LibraryCreateHeaderButton({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  const menu = useLibraryCreateMenu();

  return (
    <div className="relative">
      <button ref={menu.triggerRef} type="button" aria-label="Criar na biblioteca" aria-expanded={menu.isOpen}
        popoverTarget={menu.id} disabled={lib.isLoading || lib.busy}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
        <Plus size={15} aria-hidden="true" />Novo
      </button>
      <div id={menu.id} ref={menu.popoverRef} popover="auto" onToggle={menu.onToggle}
        className="library-create-menu" role="group" aria-label="Opções de criação">
        <LibraryCreateOptions lib={lib} onClose={menu.close} />
      </div>
    </div>
  );
}
