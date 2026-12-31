import { Link } from "react-router";
import { AlertCircle } from "lucide-react";
import { codexSheetHref } from "@/utils/codexHub";
import type { CodexEntity, CodexScopeInput } from "@/types/codex";

interface Props {
  entities: CodexEntity[];
  scope: CodexScopeInput;
  archived: boolean;
}

export function CodexOverviewPending({ entities, scope, archived }: Props) {
  if (archived) return null;
  const missingSummary = entities.filter((e) => !(e.summary ?? "").trim());
  if (missingSummary.length === 0) return null;
  const first = missingSummary[0];

  return (
    <section aria-label="Pendências verificáveis" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex min-w-0 items-center gap-2 text-xs text-foreground">
        <AlertCircle size={15} className="shrink-0 text-warning" aria-hidden="true" />
        <span>
          <strong className="font-semibold tabular-nums">{missingSummary.length}</strong>{" "}
          {missingSummary.length === 1 ? "ficha sem resumo." : "fichas sem resumo."}
        </span>
      </div>
      <Link to={codexSheetHref(scope, first.id, first.kind)} data-motion="link"
        className="text-xs font-semibold text-primary hover:underline">
        Abrir {first.name}
      </Link>
    </section>
  );
}
