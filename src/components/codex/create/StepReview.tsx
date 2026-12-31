import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepReview({ flow }: { flow: CodexDraftFlow }) {
  const missing = flow.pendingErrors;
  const p = flow.payload;
  return (
    <section aria-label="Revisão" className="flex flex-col gap-5">
      <div>
        <h2 className={styles.panelTitle}>Revisão antes de concluir</h2>
        <p className="mt-1 text-xs text-muted">Após concluir, a ficha abrirá em modo de leitura.</p>
      </div>
      {missing.length > 0 ? (
        <div role="alert" className="flex flex-col gap-2 rounded-lg border border-warning bg-warning-soft p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <AlertCircle size={15} aria-hidden="true" />{missing.length} {missing.length === 1 ? "campo pendente" : "campos pendentes"}
          </p>
          <ul className="flex flex-col gap-1">
            {missing.map((err) => (
              <li key={`${err.category_key}:${err.field_key}`}>
                <button type="button" onClick={() => flow.setStep(err.step_key)}
                  className="text-left text-xs text-foreground underline underline-offset-2 hover:text-primary">
                  {err.field_label} — {err.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-lg border border-border bg-primary-soft p-3 text-xs font-semibold text-primary">
          <CheckCircle2 size={15} aria-hidden="true" />Tudo pronto para concluir a ficha.
        </p>
      )}
      <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div><dt className="text-muted">Nome</dt><dd className="font-semibold text-foreground">{p.name.trim() || "—"}</dd></div>
        <div><dt className="text-muted">Tipo / modelo</dt><dd className="font-semibold text-foreground">{flow.selectedType?.name ?? "—"} · {flow.activeTemplate?.name ?? "—"}</dd></div>
        <div><dt className="text-muted">Imagens preparadas</dt><dd className="tabular-nums text-foreground">{p.staged_assets.length}</dd></div>
        <div><dt className="text-muted">Vínculos com obras</dt><dd className="tabular-nums text-foreground">{p.work_links.length}</dd></div>
      </dl>
    </section>
  );
}
