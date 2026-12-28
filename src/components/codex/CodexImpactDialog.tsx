import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { useCodexImpact } from "@/hooks/useCodexImpact";

export function CodexImpactDialog({ pending }: Pick<ReturnType<typeof useCodexImpact>, "pending">) {
  if (!pending) return null;
  return (
    <Modal isOpen title="Alterar vínculo do Códice?" onClose={() => pending.finish(false)}>
      <p className="text-sm leading-relaxed text-foreground">{pending.message}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={() => pending.finish(false)}>Cancelar</Button>
        <Button onClick={() => pending.finish(true)}>Confirmar mudança</Button>
      </div>
    </Modal>
  );
}
