import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { DocumentField } from "@/components/codex/sheet/DocumentField";
import { codexSheetHref } from "@/utils/codexHub";
import type { DraftField } from "@/types/codexEditing";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  field: DraftField;
  scope: CodexScopeInput;
  entityId: string;
  entities: CodexEntity[];
}

export function FieldReadRow({ field, scope, entityId, entities }: Props) {
  if (field.field_type === "document") {
    return (
      <div className={styles.field} data-codex-field={field.key} data-field-type="document">
        <div data-codex-value><DocumentField field={field} scope={scope} entityId={entityId} /></div>
      </div>
    );
  }
  const byId = new Map(entities.map((item) => [item.id, item]));
  const ids = Array.isArray(field.value) ? field.value.filter((v): v is string => typeof v === "string") : [];
  const scale = typeof field.value === "number" ? Math.max(0, Math.min(100, Math.round(field.value))) : 0;
  const text = typeof field.value === "string" ? field.value : "";

  return (
    <div className={styles.field} data-codex-field={field.key} data-field-type={field.field_type}>
      <p className="mb-1 text-xs font-bold text-muted">{field.label}</p>
      {field.field_type === "short_text" && (
        <p data-codex-value className={`text-[15px] ${text.trim() ? "font-medium text-foreground" : "text-muted"}`}>{text.trim() || "—"}</p>
      )}
      {field.field_type === "long_text" && (
        <p data-codex-value className={`${styles.proseValue} text-sm ${text.trim() ? "text-foreground" : "text-muted"}`}>{text.trim() || "—"}</p>
      )}
      {field.field_type === "scale" && (
        <div data-codex-value className="mt-1.5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-elevated">
            <div className="h-full rounded-full bg-primary" style={{ width: `${scale}%` }} />
          </div>
          <span className="text-xs font-bold tabular-nums text-foreground">{scale} / 100</span>
        </div>
      )}
      {field.field_type === "tags" && (
        <div data-codex-value className="mt-1 flex flex-wrap gap-1.5">
          {ids.length > 0 ? ids.map((tag, i) => (
            <span key={`${i}:${tag}`} className="rounded-md bg-primary-soft px-2 py-0.5 text-xs text-foreground">{tag}</span>
          )) : <span className="text-sm text-muted">—</span>}
        </div>
      )}
      {field.field_type === "reference" && (
        <div data-codex-value className="mt-1 flex flex-wrap gap-2">
          {ids.length > 0 ? ids.map((id) => {
            const target = byId.get(id);
            return target ? (
              <Link key={id} to={codexSheetHref(scope, target.id, target.kind)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground hover:border-primary hover:text-primary">
                <ArrowUpRight size={13} aria-hidden="true" />{target.name}
              </Link>
            ) : <span key={id} className="rounded-full border border-border px-3 py-1 text-xs text-muted">Ficha indisponível</span>;
          }) : <span className="text-sm text-muted">Nenhum vínculo.</span>}
        </div>
      )}
    </div>
  );
}
