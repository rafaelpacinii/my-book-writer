import type { CodexEntity } from "@/types/codex";
import type { CodexDraftField } from "@/types/codexDraft";
import styles from "./createSheet.module.css";

interface Props {
  field: CodexDraftField;
  entities: CodexEntity[];
  error?: string;
  disabled: boolean;
  onChange: (patch: Partial<CodexDraftField>) => void;
}

export function DraftReferenceField({ field, entities, error, disabled, onChange }: Props) {
  const selected = Array.isArray(field.value) ? field.value.filter((v): v is string => typeof v === "string") : [];
  const toggle = (id: string) => onChange({ value: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
  return (
    <fieldset className={`flex flex-col gap-2 ${styles.fullSpan}`} disabled={disabled}>
      <legend className="text-xs font-bold text-foreground">
        {field.label} <span className="font-normal text-muted">· Opcional</span>
      </legend>
      {entities.length === 0 ? (
        <p className="text-xs text-muted">Nenhuma outra ficha neste Códice ainda. Salve o rascunho se quiser criar o destino antes.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {entities.map((item) => (
            <button key={item.id} type="button" aria-pressed={selected.includes(item.id)} onClick={() => toggle(item.id)}
              className={`rounded-full border px-3 py-1 text-xs ${selected.includes(item.id)
                ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-background text-foreground"}`}>
              {item.name}
            </button>
          ))}
        </div>
      )}
      {error && <span role="alert" className="text-xs font-medium text-danger">{error}</span>}
    </fieldset>
  );
}
