import { ArrowLeft, ExternalLink, Link2 } from "lucide-react";
import { Link } from "react-router";
import { codexSheetHref } from "@/utils/codexHub";
import { formatCodexFieldValue } from "@/utils/worldbuildingDisplay";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  isLinked: boolean;
  onBack: () => void;
  onToggleLink: () => void;
}

export function QuickPeekSheetDetail({ sheet, scope, isLinked, onBack, onToggleLink }: Props) {
  const { entity, categories, fields } = sheet;

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground">
          <ArrowLeft size={14} aria-hidden="true" />Lista
        </button>
        <Link to={codexSheetHref(scope, entity.id, entity.kind)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          Abrir ficha<ExternalLink size={12} aria-hidden="true" />
        </Link>
      </div>
      <div>
        <h3 className="text-base font-bold text-foreground">{entity.name}</h3>
        <p className="text-xs text-muted">
          {[entity.role, entity.archetype, entity.status].filter(Boolean).join(" · ") || "Sem classificação"}
        </p>
      </div>
      {entity.summary && <p className="rounded-lg bg-background p-2.5 text-xs text-foreground">{entity.summary}</p>}
      <button type="button" onClick={onToggleLink}
        className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
          isLinked ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-foreground hover:bg-surface-hover"
        }`}>
        <Link2 size={13} aria-hidden="true" />
        {isLinked ? "Vinculado a este capítulo" : "Vincular a este capítulo"}
      </button>
      {categories.map((cat) => {
        const catFields = fields.filter((f) => f.category_id === cat.id && f.field_type !== "document");
        if (catFields.length === 0) return null;
        return (
          <section key={cat.id} className="flex flex-col gap-1.5 border-t border-border pt-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted">{cat.name}</h4>
            {catFields.map((f) => {
              const val = formatCodexFieldValue(f.value_json);
              if (!val) return null;
              return (
                <div key={f.id} className="text-xs">
                  <span className="font-semibold text-foreground">{f.label}: </span>
                  <span className="text-muted">{val}</span>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
