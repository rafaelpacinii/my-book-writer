import { X } from "lucide-react";
import { useQuickPeekCodex } from "@/hooks/useQuickPeekCodex";
import { QuickPeekSheetDetail } from "./QuickPeekSheetDetail";
import { QuickPeekEntityList } from "./QuickPeekEntityList";

interface Props {
  bookId: string;
  chapterId: string;
  profileId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function EditorQuickPeekPanel({ bookId, chapterId, profileId, isOpen, onClose }: Props) {
  const qp = useQuickPeekCodex(bookId, chapterId, profileId, isOpen);
  if (!isOpen) return null;

  return (
    <aside aria-label="Consulta rápida do Códice"
      className="absolute inset-y-0 right-0 z-20 flex h-full w-full max-w-sm shrink-0 flex-col border-l border-border bg-surface min-[1100px]:static min-[1100px]:w-80">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-foreground">Códice · Consulta rápida</h2>
        <button type="button" onClick={onClose} aria-label="Fechar consulta do Códice"
          className="rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {qp.sheet && qp.scope ? (
        <QuickPeekSheetDetail sheet={qp.sheet} scope={qp.scope} isLinked={qp.isLinked}
          onBack={() => qp.setSelectedId(null)} onToggleLink={() => void qp.toggleLinkToChapter(qp.sheet!.entity.id)} />
      ) : (
        <QuickPeekEntityList kind={qp.kind} onKindChange={qp.setKind} query={qp.query}
          onQueryChange={qp.setQuery} visible={qp.visible} isLoading={qp.isLoading}
          error={qp.error} onSelect={qp.setSelectedId} />
      )}
    </aside>
  );
}
