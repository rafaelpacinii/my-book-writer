import { Check } from "lucide-react";
import { CODEX_DRAFT_STEPS } from "@/utils/codexDraftValidation";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function CreateStepNav({ flow }: { flow: CodexDraftFlow }) {
  const pendingByStep = new Map<string, number>();
  for (const err of flow.pendingErrors) {
    pendingByStep.set(err.step_key, (pendingByStep.get(err.step_key) ?? 0) + 1);
  }
  return (
    <nav aria-label="Etapas da criação" className={styles.stepNav}>
      {CODEX_DRAFT_STEPS.map((item, idx) => {
        const current = flow.step === item.key;
        const missing = pendingByStep.get(item.key) ?? 0;
        const isOptional = item.key === "images" || item.key === "links";
        return (
          <button key={item.key} type="button" data-motion="nav"
            aria-current={current ? "step" : undefined}
            className={styles.stepBtn}
            onClick={() => flow.setStep(item.key)}>
            <span className="truncate">{idx + 1}. {item.label}</span>
            {missing > 0 ? (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-semibold tabular-nums text-foreground"
                aria-label={`${missing} pendente(s)`}>{missing}</span>
            ) : !isOptional && item.key !== "review" && item.key !== "template" ? (
              <Check size={14} aria-hidden="true" className="shrink-0 text-primary" />
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
