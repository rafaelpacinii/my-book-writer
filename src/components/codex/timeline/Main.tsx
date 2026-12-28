import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { TimelineList } from "./TimelineList";
import { TimelineEventModal } from "./TimelineEventModal";
import { useUniverseTimeline } from "@/hooks/useUniverseTimeline";


export function Main({ bookId, seriesId, universeId }: { bookId: string | null; seriesId: string | null; universeId: string | null }) {
  const tl = useUniverseTimeline(bookId, seriesId, universeId);

  return (
    <div className="flex flex-col gap-5 pb-12">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {tl.scope && !tl.archived && (
          <Button type="button" onClick={() => tl.setCreating(true)}>
            <Plus size={15} aria-hidden="true" />Novo evento
          </Button>
        )}
      </div>
      {tl.error && <ErrorState message={tl.error} onRetry={tl.retry} />}
      <LoadingRegion isLoading={tl.isLoading} label="Carregando linha do tempo"
        skeleton={<div className="skeleton-pulse h-40 rounded-xl" />}>
        {tl.events.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center">
            <p className="text-sm font-semibold text-foreground">Nenhum evento cronológico registrado.</p>
            <p className="mt-1 text-xs text-muted">Crie o primeiro marco para acompanhar a continuidade da história.</p>
          </div>
        ) : tl.scope && (
          <TimelineList tl={tl} />
        )}
      </LoadingRegion>
      {(tl.creating || tl.editing) && (
        <TimelineEventModal key={tl.editing?.id ?? "new"} isOpen initial={tl.editing} entities={tl.entities}
          bookId={tl.scope?.book_id} error={tl.error} busy={tl.busy} onClose={() => { tl.setCreating(false); tl.setEditing(null); }}
          onSave={(input) => void tl.saveEvent(input)} />
      )}
    </div>
  );
}
