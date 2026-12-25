import { PageContent } from "@/components/shared/PageContent";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { TimelineToolbar } from "./TimelineToolbar";
import { TimelineEventCard } from "./TimelineEventCard";
import { TimelineEventModal } from "./TimelineEventModal";
import { useUniverseTimeline } from "@/hooks/useUniverseTimeline";
import styles from "./timeline.module.css";

export function Main({ bookId, universeId }: { bookId: string | null; universeId: string | null }) {
  const tl = useUniverseTimeline(bookId, universeId);

  return (
    <PageContent>
      <div className={`flex flex-col gap-6 pb-16 ${styles.container}`}>
        <TimelineToolbar contexts={tl.contexts} activeContext={tl.activeContext}
          canCreate={Boolean(tl.scope && !tl.archived)} onChooseContext={tl.chooseContext}
          onCreate={() => tl.setCreating(true)} />
        <PageHeader title="Linha do Tempo" eyebrow={tl.activeContext?.name ?? "Cronologia"}
          description="Organize eventos históricos, eras e marcos cronológicos conectados às fichas do Códice." />
        {tl.error && <ErrorState message={tl.error} onRetry={tl.retry} />}
        <LoadingRegion isLoading={tl.isLoading} label="Carregando linha do tempo"
          skeleton={<div className="skeleton-pulse h-40 rounded-xl" />}>
          {tl.events.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-foreground">Nenhum evento cronológico registrado.</p>
              <p className="mt-1 text-xs text-muted">Crie o primeiro marco para acompanhar a continuidade da história.</p>
            </div>
          ) : tl.scope && (
            <ol aria-label="Eventos cronológicos" className={styles.list}>
              {tl.events.map((event, index) => (
                <li key={event.id} className={styles.row}>
                  <TimelineEventCard event={event} index={index} total={tl.events.length} scope={tl.scope!}
                    entityMap={tl.entityMap} archived={tl.archived}
                    onMoveUp={() => void tl.moveEvent(index, -1)} onMoveDown={() => void tl.moveEvent(index, 1)}
                    onEdit={() => tl.setEditing(event)} onDelete={() => void tl.removeEvent(event.id)} />
                </li>
              ))}
            </ol>
          )}
        </LoadingRegion>
        {(tl.creating || tl.editing) && (
          <TimelineEventModal key={tl.editing?.id ?? "new"} isOpen initial={tl.editing} entities={tl.entities}
            busy={tl.busy} onClose={() => { tl.setCreating(false); tl.setEditing(null); }}
            onSave={(input) => void tl.saveEvent(input)} />
        )}
      </div>
    </PageContent>
  );
}
