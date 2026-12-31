import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CODEX_DRAFT_STEPS } from "@/utils/codexDraftValidation";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function CreateStepFooter({ flow }: { flow: CodexDraftFlow }) {
  const isFirst = flow.stepIndex <= 0;
  const isLast = flow.stepIndex === CODEX_DRAFT_STEPS.length - 1;
  return (
    <footer className={styles.footer}>
      <Button type="button" variant="outline" disabled={isFirst || flow.busy} onClick={flow.goBackStep}>
        <ArrowLeft size={15} aria-hidden="true" />Voltar
      </Button>
      <p role="status" className="text-xs text-muted">{flow.statusMsg}</p>
      {isLast ? (
        <Button type="button" isLoading={flow.busy} loadingLabel="Concluindo ficha…"
          disabled={flow.archived || !flow.scope} onClick={() => void flow.complete()}>
          <Check size={15} aria-hidden="true" />Concluir ficha
        </Button>
      ) : (
        <Button type="button" disabled={flow.busy} onClick={flow.goNextStep}>
          Próximo<ArrowRight size={15} aria-hidden="true" />
        </Button>
      )}
    </footer>
  );
}
