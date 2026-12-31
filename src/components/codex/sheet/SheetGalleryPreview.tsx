import { ImagePlus } from "lucide-react";
import { CodexImageView } from "@/components/codex/CodexImageView";
import type { CodexDossierState } from "@/hooks/useCodexDossier";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  archived: boolean;
  dossier: CodexDossierState;
  mode?: "read" | "edit" | "draft" | "archived";
}

export function SheetGalleryPreview({ sheet, scope, archived, dossier, mode }: Props) {
  const { gallery } = dossier;
  const current = gallery.current;
  const shape = sheet.entity.kind === "location" ? "wide" : "portrait";
  const resolvedMode = mode ?? (archived ? "archived" : dossier.editingFields ? "edit" : "read");

  return (
    <section aria-label="Resumo da galeria" data-gallery-mode={resolvedMode} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-foreground">
          Galeria <span className="ml-1 rounded-full bg-surface-hover px-2 py-0.5 text-[11px] font-semibold text-muted">{sheet.images.length} / 64</span>
        </h2>
        <button type="button" onClick={(event) => dossier.openPanel("gallery", event.currentTarget)}
          className="text-xs font-semibold text-primary underline underline-offset-2">
          {sheet.images.length > 0 ? "Ver todas" : archived ? "Abrir" : "Adicionar"}
        </button>
      </div>
      {current ? (
        <>
          <div className={styles.railGalleryMain} data-shape={shape}>
            <CodexImageView scope={scope} entity={sheet.entity.id} image={current.id}
              alt={current.caption || `Imagem de ${sheet.entity.name}`} contain retry />
          </div>
          {sheet.images.length > 1 && (
            <div className="grid grid-cols-3 gap-1.5">
              {sheet.images.slice(0, 3).map((image, index) => (
                <button key={image.id} type="button" data-motion="thumb" aria-label={`Prévia da imagem ${index + 1}`}
                  aria-pressed={current.id === image.id} onClick={() => gallery.select(image.id)}
                  className={`aspect-[4/3] overflow-hidden rounded-md border-2 ${current.id === image.id ? "border-primary" : "border-transparent"}`}>
                  <CodexImageView scope={scope} entity={sheet.entity.id} image={image.id} alt="" />
                </button>
              ))}
            </div>
          )}
          {current.caption && <p className="line-clamp-2 text-xs text-muted">{current.caption}</p>}
        </>
      ) : (
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span>Sem imagens vinculadas.</span>
          {!archived && (
            <button type="button" onClick={(event) => dossier.openPanel("gallery", event.currentTarget)}
              className="inline-flex items-center gap-1 rounded-md border border-control-border bg-background px-2.5 py-1.5 font-semibold text-foreground hover:border-primary">
              <ImagePlus size={13} aria-hidden="true" />Adicionar
            </button>
          )}
        </div>
      )}
    </section>
  );
}
