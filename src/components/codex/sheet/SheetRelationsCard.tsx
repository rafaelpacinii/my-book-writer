import { ArrowUpRight, Link2 } from "lucide-react";
import { Link } from "react-router";
import { codexSheetHref } from "@/utils/codexHub";
import type { DerivedRelation } from "@/utils/codexDossier";
import type { CodexScopeInput } from "@/types/codex";

interface Props {
  scope: CodexScopeInput;
  relations: DerivedRelation[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function SheetRelationsCard({ scope, relations, isLoading, error, onRetry }: Props) {
  return (
    <section aria-label="Vínculos entre fichas" className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 size={15} className="text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-foreground">Vínculos</h2>
        </div>
        <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">{relations.length}</span>
      </div>
      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          <span>Não foi possível resolver os vínculos.</span>
          <button type="button" onClick={onRetry} className="font-bold underline">Tentar novamente</button>
        </div>
      )}
      {!error && isLoading && relations.length > 0 && <p className="text-xs text-muted">Carregando vínculos…</p>}
      {!error && relations.length === 0 && (
        <p className="text-xs text-muted">Nenhum vínculo entre fichas preenchido nos campos.</p>
      )}
      {relations.length > 0 && (
        <ul className="flex flex-col gap-2">
          {relations.map((item) => (
            <li key={item.key}>
              {item.target ? (
                <Link to={codexSheetHref(scope, item.target.id, item.target.kind)}
                  className="flex flex-col gap-0.5 rounded-lg border border-border bg-background px-3 py-2 hover:border-primary">
                  <span className="text-[11px] text-muted">{item.fieldLabel}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                    <ArrowUpRight size={13} className="text-primary" aria-hidden="true" />{item.target.name}
                  </span>
                </Link>
              ) : (
                <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background px-3 py-2">
                  <span className="text-[11px] text-muted">{item.fieldLabel}</span>
                  <span className="text-xs text-muted">Ficha indisponível</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
