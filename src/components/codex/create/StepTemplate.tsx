import { Select } from "@/components/ui/Select";
import { ModelPreview } from "@/components/codex/ModelPreview";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepTemplate({ flow }: { flow: CodexDraftFlow }) {
  return (
    <section aria-label="Tipo e modelo" className="flex flex-col gap-5">
      <div>
        <h2 className={styles.panelTitle}>Tipo e modelo</h2>
        <p className="mt-1 text-xs text-muted">Escolha a categoria principal e a estrutura inicial da ficha.</p>
      </div>
      <div className={styles.fieldGrid}>
        <Select label="Tipo de ficha" value={flow.selectedType?.id ?? ""} disabled={flow.busy || flow.archived}
          onChange={(e) => flow.chooseType(e.target.value)}>
          {flow.types.map((type) => (
            <option key={type.id} value={type.id}>{type.name}{type.is_system ? "" : " · Personalizado"}</option>
          ))}
        </Select>
        <Select label="Modelo de ficha" value={flow.activeTemplate?.id ?? ""} disabled={flow.busy || flow.archived || flow.models.isLoading}
          onChange={(e) => flow.chooseTemplate(e.target.value)}>
          {flow.models.templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>{tpl.name}{tpl.preset_key ? " · Inicial" : ""}</option>
          ))}
        </Select>
      </div>
      {flow.activeTemplate && <ModelPreview model={flow.activeTemplate} />}
    </section>
  );
}
