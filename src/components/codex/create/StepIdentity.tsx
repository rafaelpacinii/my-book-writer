import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepIdentity({ flow }: { flow: CodexDraftFlow }) {
  const nameError = flow.errors.find((e) => e.field_key === "name")?.message;
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (flow.focusFieldKey === "name") { nameRef.current?.focus(); flow.clearFocusFieldKey(); }
  }, [flow]);
  const p = flow.payload;
  const update = (patch: Partial<typeof p>) => flow.setPayload((prev) => ({ ...prev, ...patch }));
  return (
    <section aria-label="Identidade" className="flex flex-col gap-5">
      <div>
        <h2 className={styles.panelTitle}>Identidade</h2>
        <p className="mt-1 text-xs text-muted">Apenas o nome é obrigatório. Os demais campos ajudam na leitura e na busca.</p>
      </div>
      <div className={styles.fieldGrid}>
        <div className={styles.fullSpan}>
          <Input ref={nameRef} label="Nome da ficha" required maxLength={160} value={p.name}
            error={nameError} disabled={flow.busy || flow.archived}
            onChange={(e) => update({ name: e.target.value })} />
        </div>
        <Input label="Papel na história" value={p.role} disabled={flow.busy || flow.archived}
          onChange={(e) => update({ role: e.target.value })} />
        <Input label="Título ou arquétipo" value={p.archetype} disabled={flow.busy || flow.archived}
          onChange={(e) => update({ archetype: e.target.value })} />
        <Input label="Status" value={p.status} disabled={flow.busy || flow.archived}
          onChange={(e) => update({ status: e.target.value })} />
        <Input label="Tags" hint="Separe as tags por vírgulas." value={p.tags.join(", ")}
          disabled={flow.busy || flow.archived}
          onChange={(e) => update({ tags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
        <label className={`flex flex-col gap-1.5 text-xs font-bold text-foreground ${styles.fullSpan}`}>
          Resumo
          <textarea rows={3} value={p.summary} disabled={flow.busy || flow.archived}
            onChange={(e) => update({ summary: e.target.value })}
            className="w-full resize-y rounded-lg border border-control-border bg-background p-3 text-sm font-normal text-foreground" />
        </label>
      </div>
    </section>
  );
}
