import { ArrowUpRight, Clock } from "lucide-react";
import { Link } from "react-router";
import { TimelineEventActions } from "./TimelineEventActions";
import { codexSheetHref } from "@/utils/codexHub";
import { parseTimelineEntityIds } from "@/utils/worldbuildingDisplay";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";
import type { TimelineEvent } from "@/types/worldbuilding";
import styles from "./timeline.module.css";

interface Props {
  event: TimelineEvent;
  index: number;
  total: number;
  scope: CodexScopeInput;
  entityMap: Map<string, CodexEntity>;
  archived: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TimelineEventCard(props: Props) {
  const { event, index, total, scope, entityMap, archived } = props;
  const linked = parseTimelineEntityIds(event.entity_ids_json)
    .map((id) => entityMap.get(id))
    .filter((e): e is CodexEntity => Boolean(e));

  return (
    <>
      <div className={styles.eraCol}>{event.era_label || "Sem era"}</div>
      <div className={styles.axis} aria-hidden="true"><span className={styles.dot} /></div>
      <article className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {event.era_label && (
              <span className={`${styles.eraMobile} mb-1 items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary`}>
                <Clock size={11} aria-hidden="true" />{event.era_label}
              </span>
            )}
            <h3 className="font-display text-xl font-normal leading-snug text-foreground">{event.title}</h3>
          </div>
          {!archived && (
            <TimelineEventActions title={event.title} index={index} total={total}
              onMoveUp={props.onMoveUp} onMoveDown={props.onMoveDown}
              onEdit={props.onEdit} onDelete={props.onDelete} />
          )}
        </div>
        {event.description && <p className={`${styles.description} text-sm text-muted`}>{event.description}</p>}
        {linked.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {linked.map((entity) => (
              <Link key={entity.id} to={codexSheetHref(scope, entity.id, entity.kind)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary">
                <ArrowUpRight size={12} aria-hidden="true" />{entity.name}
              </Link>
            ))}
          </div>
        )}
      </article>
    </>
  );
}
