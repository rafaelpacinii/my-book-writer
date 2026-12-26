import { DragHandle } from "@/components/drag/DragHandle";
import type { DragHandleProps } from "@/hooks/drag/useDragSensor";
import { Edit3, MapPin, User } from "lucide-react";
import { Link } from "react-router";
import { PLOT_STATUS_LABELS, PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus } from "@/types/worldbuilding";
import type { ChapterSummary } from "@/types/chapter";
import type { CodexEntity } from "@/types/codex";

interface Props {
  heading: string;
  handle?: DragHandleProps;
  dragId?: string;
  handleRef?: (element: Element | null) => void;
  bookId: string;
  chapter: ChapterSummary;
  meta?: ChapterPlotMetadata;
  entityMap: Map<string, CodexEntity>;
  onEditPlot: () => void;
  onStatusChange: (status: ChapterPlotStatus) => void;
}

export function ChapterPlotCard({ heading, handle, dragId, handleRef, bookId, chapter, meta, entityMap, onEditPlot, onStatusChange }: Props) {
  const pov = meta?.pov_entity_id ? entityMap.get(meta.pov_entity_id) : undefined;
  const loc = meta?.location_entity_id ? entityMap.get(meta.location_entity_id) : undefined;
  const status = meta?.plot_status ?? "draft";

  return (
    <article data-motion="card" data-chapter-id={chapter.id} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3.5 shadow-xs">
      <div className="flex items-center gap-1.5">
        <DragHandle label={`Arrastar ${chapter.title}`} binding={handle} dragId={dragId} buttonRef={handleRef} />
        <span className="text-xs font-semibold text-primary">{heading} · {meta?.plot_act || "Ato 1"}</span>
      </div>
      <div className="flex items-start justify-between gap-2">
        <Link to={`/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapter.id)}`}
          className="text-sm font-bold text-foreground hover:text-primary">
          {chapter.title}
        </Link>
        <button type="button" onClick={onEditPlot} aria-label={`Editar trama de ${chapter.title}`}
          className="rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
          <Edit3 size={14} aria-hidden="true" />
        </button>
      </div>
      {meta?.synopsis && <p title={meta.synopsis} className="line-clamp-3 text-xs text-muted">{meta.synopsis}</p>}
      <div className="empty:hidden flex flex-wrap gap-1.5 text-[11px]">
        {pov && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 font-medium text-primary">
            <User size={11} aria-hidden="true" />POV: {pov.name}
          </span>
        )}
        {loc && (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2 py-0.5 font-medium text-foreground">
            <MapPin size={11} aria-hidden="true" />{loc.name}
          </span>
        )}
      </div>
      <select aria-label={`Status de ${chapter.title}`} value={status}
        onChange={(e) => onStatusChange(e.target.value as ChapterPlotStatus)}
        className="h-8 rounded-lg border border-control-border bg-background px-2 text-xs text-foreground">
        {PLOT_STATUS_ORDER.map((s) => (
          <option key={s} value={s}>{PLOT_STATUS_LABELS[s]}</option>
        ))}
      </select>
    </article>
  );
}
