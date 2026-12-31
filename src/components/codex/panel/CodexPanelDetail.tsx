import { Archive, Check, ExternalLink, Plus } from "lucide-react";
import { useCodexPanelSheet } from "@/hooks/useCodexPanelSheet";
import { CodexImageView } from "@/components/codex/CodexImageView";
import { CodexPanelDetailFields } from "./CodexPanelDetailFields";
import { resolveEntityType } from "@/lib/codex/types";
import { codexLabels } from "@/utils/codexHub";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelDetail({ panel }: { panel: CodexPanelStore }) {
  const scope = panel.ownerScope;
  const { sheet, resolvedNames, error, loading } = useCodexPanelSheet(scope, panel.selectedEntityId);

  if (loading) return <p className="p-4 text-xs text-muted">Carregando ficha…</p>;
  if (error || !sheet || !scope) return (
    <div role="alert" className="p-4 text-xs text-danger">
      <p>{error ?? "Ficha não encontrada."}</p>
      <button type="button" onClick={() => { panel.setSelectedEntityId(null); panel.setPanelView("list"); }} className="mt-2 font-semibold underline">Voltar para a lista</button>
    </div>
  );

  const e = sheet.entity;
  const typeLabel = resolveEntityType(e, panel.types)?.name ?? codexLabels[e.kind].singular;
  const primary = sheet.images.find((img) => img.is_primary) ?? null;
  const linked = panel.activeProject?.chapterId ? panel.isLinkedToActiveChapter(e.id) : false;
  const matchMeta = panel.items.find((i) => i.entity.id === e.id);
  const sources = matchMeta?.context_labels.length ? matchMeta.context_labels.join(" · ") : panel.ownerLabel;

  return (
    <div className={styles.scroll}>
      <div className="flex items-start gap-3 border-b border-border pb-3">
        <div className={styles.portraitEditorial} aria-hidden="true">
          {primary ? <CodexImageView scope={scope} entity={e.id} image={primary.id} alt="" /> : (e.name.trim().slice(0, 2).toUpperCase() || "?")}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">{typeLabel}</span>
            {e.status && <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted">{e.status}</span>}
            {panel.isArchived && <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-hover px-2 py-0.5 text-[11px] text-muted"><Archive size={11} aria-hidden="true" />Arquivado</span>}
          </div>
          <h3 className={`${styles.detailHeading} break-words`}>{e.name}</h3>
          {e.role && <p className="mt-0.5 break-words text-xs font-medium text-muted">{e.role}</p>}
        </div>
      </div>
      {e.summary && <p className="m-0 break-words text-xs leading-relaxed text-foreground">{e.summary}</p>}
      <CodexPanelDetailFields fields={sheet.fields} allItems={panel.items} resolvedNames={resolvedNames} onNavigateEntity={panel.openEntityDetail} />
      {sources && <p className="m-0 text-[11px] text-muted"><strong className="font-semibold text-foreground">Fonte:</strong> {sources}</p>}
      {panel.linkError && <p role="alert" className="text-xs text-danger">{panel.linkError}</p>}
      <div className="mt-1 flex flex-wrap gap-2 border-t border-border pt-3">
        {panel.activeProject?.chapterId && !panel.isArchived && (
          <button type="button" disabled={panel.linkBusy} onClick={() => void panel.toggleLinkToActiveChapter(e.id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium ${linked ? "border-success bg-success-soft text-success" : "border-control-border bg-background text-foreground"}`}>
            {linked ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
            {linked ? "Vinculado ao capítulo" : "Vincular ao capítulo"}
          </button>
        )}
        <button type="button" onClick={() => panel.expandToFullCodex()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-control-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-surface-hover">
          <ExternalLink size={13} aria-hidden="true" />Abrir ficha completa
        </button>
      </div>
    </div>
  );
}
