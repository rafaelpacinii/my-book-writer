import { Link } from "react-router";
import { Star } from "lucide-react";
import { CodexImageView } from "@/components/codex/CodexImageView";
import { CodexTypeIcon } from "@/components/codex/CodexTypeIcon";
import { resolveEntityType } from "@/lib/codex/types";
import { codexLabels, codexSheetHref } from "@/utils/codexHub";
import type { CodexEntity, CodexEntityType, CodexScopeInput } from "@/types/codex";
import styles from "@/components/codex/codexCatalog.module.css";

interface Props {
  entity: CodexEntity;
  scope: CodexScopeInput;
  types?: CodexEntityType[];
  origin?: string;
  archived?: boolean;
  isHomonym?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onToggleFavorite?: (entity: CodexEntity) => void;
}

export function CodexCatalogCard({
  entity, scope, origin, types = [], archived = false, isHomonym = false, isSelected = false, onSelect, onToggleFavorite,
}: Props) {
  const resolved = resolveEntityType(entity, types);
  const typeLabel = resolved?.name ?? codexLabels[entity.kind].singular;
  const subtitle = (entity.role || entity.archetype || "").trim();

  return (
    <article data-codex-id={entity.id} data-selected={isSelected || undefined} data-motion="card" className={styles.card}>
      {onToggleFavorite && !archived && (
        <button type="button" data-motion="icon" aria-pressed={Boolean(entity.is_favorite)}
          aria-label={entity.is_favorite ? `Remover ${entity.name} dos favoritos` : `Favoritar ${entity.name}`}
          onClick={() => onToggleFavorite(entity)}
          className={`${styles.favorite} ${entity.is_favorite ? "text-warning" : "text-muted"}`}>
          <Star size={14} aria-hidden="true" fill={entity.is_favorite ? "currentColor" : "none"} />
        </button>
      )}
      <Link to={codexSheetHref(scope, entity.id, entity.kind)} aria-label={`Ver ficha de ${entity.name}`}
        onFocus={onSelect} onMouseDown={onSelect} className={styles.cardLink}>
        <div className={styles.metaRow}>
          <span className={styles.typeChip}>
            <CodexTypeIcon name={resolved?.icon} size={13} strokeWidth={1.75} />
            <span>{typeLabel}</span>
          </span>
          {isHomonym && (
            <span className="rounded-full border border-warning bg-warning-soft px-2 py-0.5 text-[10px] font-semibold text-foreground">
              Homônimo
            </span>
          )}
        </div>
        <div className={styles.body}>
          {entity.primary_image_id && (
            <div className={styles.portrait}>
              <CodexImageView scope={scope} entity={entity.id} image={entity.primary_image_id} alt={`Imagem principal de ${entity.name}`} />
            </div>
          )}
          <div className={styles.text}>
            <h2 className={styles.title}>{entity.name}</h2>
            {subtitle && <p className={styles.role}>{subtitle}</p>}
            {entity.summary && <p className={styles.summary}>{entity.summary}</p>}
            {origin && <p className="truncate text-xs text-muted">Origem · {origin}</p>}
            {entity.status && <span className={styles.status}>{entity.status}</span>}
          </div>
        </div>
      </Link>
    </article>
  );
}
