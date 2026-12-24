import { ArrowDown, ArrowUp, Edit3, Trash2 } from "lucide-react";

interface Props {
  title: string;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TimelineEventActions({ title, index, total, onMoveUp, onMoveDown, onEdit, onDelete }: Props) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onMoveUp} disabled={index === 0} aria-label={`Mover ${title} para cima`}
        className="rounded p-1.5 text-muted hover:bg-surface-hover hover:text-foreground disabled:opacity-30">
        <ArrowUp size={14} aria-hidden="true" />
      </button>
      <button type="button" onClick={onMoveDown} disabled={index === total - 1} aria-label={`Mover ${title} para baixo`}
        className="rounded p-1.5 text-muted hover:bg-surface-hover hover:text-foreground disabled:opacity-30">
        <ArrowDown size={14} aria-hidden="true" />
      </button>
      <button type="button" onClick={onEdit} aria-label={`Editar ${title}`}
        className="rounded p-1.5 text-muted hover:bg-surface-hover hover:text-foreground">
        <Edit3 size={14} aria-hidden="true" />
      </button>
      <button type="button" onClick={onDelete} aria-label={`Excluir ${title}`}
        className="rounded p-1.5 text-muted hover:bg-danger-soft hover:text-danger">
        <Trash2 size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
