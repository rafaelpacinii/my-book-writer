import { QuickPeekIdentity } from "./QuickPeekIdentity";
import { ArrowLeft, ExternalLink, Link2 } from "lucide-react";
import { Link } from "react-router";
import { codexSheetHref } from "@/utils/codexHub";
import { formatCodexFieldValue } from "@/utils/worldbuildingDisplay";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  isLinked: boolean;
  busy: boolean;
  linkError: boolean;
  onBack: () => void;
  onToggleLink: () => void;
}

export function QuickPeekSheetDetail({ sheet, scope, isLinked, busy, linkError, onBack, onToggleLink }: Props) {
  const { entity, categories, fields } = sheet;

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" data-back onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground">
          <ArrowLeft size={14} aria-hidden="true" />Lista
        </button>
        <Link to={codexSheetHref(scope, entity.id, entity.kind)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          Abrir ficha<ExternalLink size={12} aria-hidden="true" />
        </Link>
      </div>
      <QuickPeekIdentity sheet={sheet} scope={scope} />
      {linkError && <p role="alert" className="text-xs text-danger">Vínculo não salvo. Tente novamente.</p>}
      <button type="button" disabled={busy} aria-pressed={isLinked} onClick={onToggleLink}
        className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
          isLinked ? "border-primary bg-primary-soft text-primary" : "border-border bg-background text-foreground hover:bg-surface-hover"
        }`}>
        <Link2 size={13} aria-hidden="true" />
        {isLinked ? "Vinculado a este capítulo" : "Vincular a este capítulo"}
      </button>
      {categories.map((cat) => {
        const catFields = fields.filter((f) => f.category_id === cat.id && f.field_type !== "document");
        if (!catFields.some(f => formatCodexFieldValue(f.value_json))) return null;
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
