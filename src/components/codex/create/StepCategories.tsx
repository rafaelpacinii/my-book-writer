import { DraftFieldInput } from "./DraftFieldInput";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepCategories({ flow }: { flow: CodexDraftFlow }) {
  const errMap = new Map(flow.errors.map((e) => [e.field_key, e.message]));
  return (
    <section aria-label="Categorias" className="flex flex-col gap-6">
      <div>
        <h2 className={styles.panelTitle}>Categorias e campos</h2>
        <p className="mt-1 text-xs text-muted">Preencha todos os campos aplicáveis do modelo. Zero é válido em escalas.</p>
      </div>
      {flow.payload.categories.length === 0 ? (
        <p className="text-sm text-muted">Este modelo não possui categorias configuradas.</p>
      ) : (
        flow.payload.categories.map((cat) => (
          <div key={cat.key} className="flex flex-col gap-4 border-t border-border pt-4 first:border-t-0 first:pt-0">
            <h3 className="font-display text-xl text-foreground">{cat.name}</h3>
            <div className={styles.fieldGrid}>
              {cat.fields.map((field) => (
                <DraftFieldInput
                  key={field.key}
                  field={field}
                  entities={flow.catalog.entities}
                  error={errMap.get(field.key)}
                  shouldFocus={flow.focusFieldKey === field.key}
                  onFocused={flow.clearFocusFieldKey}
                  disabled={flow.busy || flow.archived}
                  onChange={(patch) => flow.updateField(cat.key, field.key, patch)}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
