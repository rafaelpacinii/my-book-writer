import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";

export function TemplateSwitchModal({ flow }: { flow: CodexDraftFlow }) {
  const pending = flow.pendingSwitch;
  if (!pending) return null;
  return (
    <Modal isOpen title="Trocar modelo da ficha?" onClose={() => flow.setPendingSwitch(null)}>
      <div className="flex flex-col gap-3 text-sm text-foreground">
        <p>Você escolheu <strong>{pending.templateName}</strong>. Confira o que será reaproveitado antes de aplicar:</p>
        {pending.keptFields.length > 0 && (
          <p className="text-xs text-muted">
            <strong className="text-foreground">Mantidos:</strong> {pending.keptFields.join(", ")}
          </p>
        )}
        <p className="text-xs text-danger">
          <strong>Campos incompatíveis que serão descartados:</strong> {pending.discardedFields.join(", ")}
        </p>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => flow.setPendingSwitch(null)}>Manter modelo atual</Button>
          <Button type="button" onClick={() => flow.applyTemplateImmediate(pending.templateId, pending.schemaJson, pending.mergedCategories)}>
            Trocar modelo
          </Button>
        </div>
      </div>
    </Modal>
  );
}
