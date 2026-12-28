import { CodexImageView } from "./CodexImageView";
import { Link } from "react-router";
import type { LucideIcon } from "lucide-react";
import { resolveEntityType } from "@/lib/codex/types";
import { codexSheetHref } from "@/utils/codexHub";
import type { CodexEntity, CodexEntityType, CodexScopeInput } from "@/types/codex";

interface Props {
  title: string;
  icon?: LucideIcon;
  iconClassName?: string;
  emptyText: string;
  entities: CodexEntity[];
  types: CodexEntityType[];
  scope: CodexScopeInput;
}

export function CodexOverviewEntityList({ title, icon: Icon, iconClassName, emptyText, entities, types, scope }: Props) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 flex items-center gap-2 font-display text-xl text-foreground">
        {Icon && <Icon size={16} className={iconClassName} aria-hidden="true" />}{title}
      </h2>
      {entities.length === 0 ? <p className="text-xs text-muted">{emptyText}</p> : (
        <ul className="space-y-1.5">{entities.map((entity) => (
          <li key={entity.id}>
            <Link to={codexSheetHref(scope, entity.id, entity.kind)} data-motion="list-item"
              className="flex items-center gap-3 border-b border-border px-2.5 py-2 text-sm text-foreground hover:bg-surface-hover">
              {entity.primary_image_id && <div className="h-16 w-14 shrink-0 overflow-hidden rounded">
                <CodexImageView scope={scope} entity={entity.id} image={entity.primary_image_id} alt="" />
              </div>}
              <span className="min-w-0 flex-1 truncate font-medium">{entity.name}</span>
              <span className="ml-2 shrink-0 text-xs text-muted">{resolveEntityType(entity, types)?.name ?? entity.kind}</span>
            </Link>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
