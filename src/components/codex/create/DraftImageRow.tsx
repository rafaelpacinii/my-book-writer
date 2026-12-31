import { Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CodexDraftStagedAsset } from "@/types/codexDraft";

interface Props {
  item: CodexDraftStagedAsset;
  preview?: string;
  onSetPrimary: () => void;
  onRemove: () => void;
}

export function DraftImageRow({ item, preview, onSetPrimary, onRemove }: Props) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-background p-2.5">
      {preview && <img src={preview} alt={item.original_filename} className="h-12 w-12 rounded object-cover" />}
      <span className="min-w-0 flex-1 truncate text-xs text-foreground">{item.original_filename}</span>
      <Button type="button" variant="ghost" aria-label="Definir como principal" aria-pressed={item.is_primary} onClick={onSetPrimary}>
        <Star size={14} className={item.is_primary ? "text-warning" : "text-muted"} />
      </Button>
      <Button type="button" variant="ghost" aria-label={`Remover ${item.original_filename}`} onClick={onRemove}>
        <Trash2 size={14} className="text-danger" />
      </Button>
    </li>
  );
}
