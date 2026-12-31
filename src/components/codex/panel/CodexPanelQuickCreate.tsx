import { useQuickCreateCodex } from "@/hooks/useQuickCreateCodex";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelQuickCreate({ panel }: { panel: CodexPanelStore }) {
  const form = useQuickCreateCodex(panel);
  const destination = panel.ownerLabel ?? panel.projectName ?? "Códice";

  return (
    <form onSubmit={(e) => void form.submit(e)} className="flex min-h-0 flex-1 flex-col">
      <div className={styles.scroll}>
        <p className="m-0 rounded-lg bg-background px-2.5 py-1.5 text-[11px] text-muted">
          Salvar em: <strong className="font-semibold text-foreground">{destination}</strong>
        </p>
        <label className="flex flex-col gap-1 text-xs font-semibold">Nome obrigatório
          <input required value={form.name} onChange={(e) => form.setName(e.target.value)} autoFocus
            className="h-9 rounded-lg border border-control-border bg-background px-2.5 text-xs font-normal text-foreground" />
        </label>
        {form.homonyms.length > 0 && (
          <p role="status" className="rounded-lg border border-warning bg-warning-soft px-2.5 py-2 text-[11px] text-foreground">
            <strong>Possíveis homônimos ({form.homonyms.length}):</strong> {form.homonyms.map((h) => h.name).join(", ")}. Você pode prosseguir sem mesclar.
          </p>
        )}
        <label className="flex flex-col gap-1 text-xs font-semibold">Tipo de ficha
          <select aria-label="Tipo de ficha" value={form.entityTypeId} onChange={(e) => form.selectType(e.target.value)}
            className="h-9 rounded-lg border border-control-border bg-background px-2.5 text-xs font-normal text-foreground">
            {panel.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        {form.compatibleTemplates.length > 0 && (
          <label className="flex flex-col gap-1 text-xs font-semibold">Modelo compatível
            <select aria-label="Modelo compatível" value={form.templateId} onChange={(e) => form.setTemplateId(e.target.value)}
              className="h-9 rounded-lg border border-control-border bg-background px-2.5 text-xs font-normal text-foreground">
              <option value="">Modelo padrão do tipo</option>
              {form.compatibleTemplates.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.name}</option>)}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs font-semibold">Resumo opcional
          <textarea value={form.summary} onChange={(e) => form.setSummary(e.target.value)} rows={3}
            className="rounded-lg border border-control-border bg-background p-2 text-xs font-normal text-foreground" />
        </label>
        {panel.activeProject && panel.activeProject.kind !== "universe" && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.associateWork} onChange={(e) => form.setAssociateWork(e.target.checked)} />
            Associar a {panel.projectName ?? "esta obra"}
          </label>
        )}
        {panel.activeProject?.chapterId && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.linkChapter} onChange={(e) => form.setLinkChapter(e.target.checked)} />
            Vincular ao capítulo atual
          </label>
        )}
        <p className="m-0 text-[11px] text-muted">Cadastro rápido: você pode enriquecer campos e imagens depois na ficha completa.</p>
        {form.error && <p role="alert" className="text-xs text-danger">{form.error}</p>}
      </div>
      <div className={styles.footer}>
        <button type="button" data-motion="link" disabled={form.busy} onClick={form.cancel}
          className="text-xs font-medium text-muted hover:text-foreground disabled:opacity-50">Cancelar</button>
        <button type="submit" data-motion="primary" disabled={form.busy || !form.name.trim()}
          className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50">
          {form.busy ? "Criando..." : "Criar ficha"}
        </button>
      </div>
    </form>
  );
}
