import { Star } from "lucide-react";
import { CodexImageView } from "@/components/codex/CodexImageView";
import { codexLabels } from "@/utils/codexHub";
import type { CodexScopeInput, ContextualCodexEntity } from "@/types/codex";
import styles from "./codexPanel.module.css";

interface Props {
  item: ContextualCodexEntity;
  scope: CodexScopeInput;
  showOrigin?: boolean;
  onSelect: (id: string) => void;
}

export function CodexPanelEntityRow({ item, scope, showOrigin = false, onSelect }: Props) {
  const { entity } = item;
  const initials = entity.name.trim().slice(0, 2).toUpperCase() || "?";
  const subtitle = entity.role?.trim() || item.entity_type_name || codexLabels[entity.kind].singular;
  const originLabel = showOrigin && item.context_labels[0] ? item.context_labels[0] : null;

  return (
    <button type="button" onClick={() => onSelect(entity.id)} className={styles.row}>
      <span className={styles.avatarCompact} aria-hidden="true">
        {entity.primary_image_id ? (
          <CodexImageView scope={scope} entity={entity.id} image={entity.primary_image_id} alt="" />
        ) : initials}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-foreground">{entity.name}</span>
        <span className="block truncate text-[11px] text-muted">{subtitle}</span>
        {originLabel && (
          <span className="mt-0.5 inline-block max-w-full truncate rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted">
            {originLabel}
          </span>
        )}
      </span>
      {entity.is_favorite && (
        <Star size={13} aria-hidden="true" fill="currentColor" className="shrink-0 text-warning" />
      )}
    </button>
  );
}
