import { Link } from "react-router";
import { TimelineEventActions } from "./TimelineEventActions";
import { CodexImageView } from "../CodexImageView";
import { codexSheetHref } from "@/utils/codexHub";
import { parseTimelineEntityIds } from "@/utils/worldbuildingDisplay";
import { useChapters } from "@/hooks/useChapters";
import type { useUniverseTimeline } from "@/hooks/useUniverseTimeline";
import type { TimelineEvent } from "@/types/worldbuilding";

interface Props {
  tl: ReturnType<typeof useUniverseTimeline>;
  event: TimelineEvent;
  filtered: boolean;
}

export function TimelineEventCard({ tl, event, filtered }: Props) {
  const index = tl.events.indexOf(event);
  const scope = tl.scope;
  const bookId = event.origin_book_id ?? event.book_id;
  const { chapters } = useChapters(event.chapter_id ? bookId : null);
  const chapter = chapters.find(c => c.id === event.chapter_id);
  if (!scope) return null;
  return (
    <article aria-live="polite" className="min-w-0 space-y-4 border-l border-border pl-5 md:sticky md:top-2">
      <h2 className="break-words font-display text-2xl">{event.title}</h2>
      {chapter && bookId && <Link className="text-sm text-primary hover:underline"
        to={"/books/editor?" + new URLSearchParams({ bookId, chapterId: chapter.id })}>{chapter.title}</Link>}
      <p className="whitespace-pre-line break-words text-sm leading-relaxed">{event.description}</p>
      {parseTimelineEntityIds(event.entity_ids_json).map(id => {
        const entity = tl.entityMap.get(id);
        return entity && (
          <Link key={id} to={codexSheetHref(scope, id, entity.kind)}
            className="flex items-center gap-3 border-b border-border py-2 text-sm hover:text-primary">
            {entity.primary_image_id && <div className="h-14 w-12 shrink-0 overflow-hidden rounded">
              <CodexImageView scope={scope} entity={id} image={entity.primary_image_id} alt="" />
            </div>}
            {entity.name}
          </Link>
        );
      })}
      {!tl.archived && (
        <fieldset disabled={tl.busy}>
          <TimelineEventActions title={event.title} index={filtered ? 0 : index} total={filtered ? 1 : tl.events.length}
            onMoveUp={() => void tl.moveEvent(index, -1)} onMoveDown={() => void tl.moveEvent(index, 1)}
            onEdit={() => tl.setEditing(event)} onDelete={() => void tl.removeEvent(event.id)} />
          {filtered && <p className="text-xs text-muted">Limpe os filtros para reordenar os eventos.</p>}
        </fieldset>
      )}
    </article>
  );
}
