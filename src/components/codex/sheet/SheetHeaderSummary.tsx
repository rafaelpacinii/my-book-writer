import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CodexImageView } from "@/components/codex/CodexImageView";
import { SheetPendingBadges } from "@/components/codex/sheet/SheetPendingBadges";
import { codexLabels } from "@/utils/codexHub";
import { parseEntityTags } from "@/utils/codexDossier";
import type { CodexDossierState } from "@/hooks/useCodexDossier";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  archived: boolean;
  dossier: CodexDossierState;
}

export function SheetHeaderSummary({ sheet, scope, archived, dossier }: Props) {
  const { entity } = sheet;
  const primary = sheet.images.find((item) => item.is_primary) ?? sheet.images[0];
  const tags = parseEntityTags(entity.tags_json);
  const meta = [entity.role, entity.archetype, entity.status].filter(Boolean).join(" · ");
  const initial = entity.name.trim().slice(0, 1).toUpperCase() || "?";
  const shape = entity.kind === "location" ? "wide" : "portrait";

  return (
    <section className={styles.hero} aria-label="Resumo da ficha">
      <button type="button" data-motion="thumb" className={styles.heroAvatar} data-shape={shape} data-empty={!primary}
        aria-label={primary ? `Abrir galeria (${sheet.images.length})` : "Adicionar imagens"}
        onClick={(event) => dossier.togglePanel("gallery", event.currentTarget)}>
        {primary ? <CodexImageView scope={scope} entity={entity.id} image={primary.id}
          alt={primary.caption || `Imagem principal de ${entity.name}`} /> : <span aria-hidden="true">{initial}</span>}
      </button>
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 className={styles.heroTitle}>{entity.name}</h1>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.13em] text-muted">
            {codexLabels[entity.kind].singular}
          </span>
        </div>
        {(meta || tags.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
            {meta && <span>{meta}</span>}
            {tags.map((tag, index) => (
              <span key={`${index}:${tag}`} className="rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-foreground">{tag}</span>
            ))}
          </div>
        )}
        {entity.summary && (
          <div className={styles.heroSummaryRow}>
            <p className={`text-xs text-muted ${dossier.summaryExpanded ? "whitespace-pre-line" : styles.heroSummaryClamped}`}>{entity.summary}</p>
            <button type="button" onClick={dossier.toggleSummary} className="shrink-0 text-xs font-semibold text-primary underline underline-offset-2">
              {dossier.summaryExpanded ? "Ocultar resumo" : "Ler resumo"}
            </button>
          </div>
        )}
        <SheetPendingBadges dossier={dossier} />
      </div>
      <div className={styles.heroActions}>
        <Button type="button" variant="outline" className="min-h-9 px-3 text-xs" aria-expanded={dossier.activePanel === "identity"}
          onClick={(event) => dossier.togglePanel("identity", event.currentTarget)}>
          <Pencil size={14} aria-hidden="true" />{archived ? "Ver identidade" : "Editar identidade"}
        </Button>
      </div>
    </section>
  );
}
