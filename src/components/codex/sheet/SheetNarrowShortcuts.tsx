import { BookOpen, Image as ImageIcon, Link2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CodexDossierState } from "@/hooks/useCodexDossier";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  imageCount: number;
  archived: boolean;
  dossier: CodexDossierState;
}

export function SheetNarrowShortcuts({ imageCount, archived, dossier }: Props) {
  const { activePanel, appearances, relations } = dossier;
  const galleryLabel = imageCount > 0
    ? `Galeria (${imageCount})`
    : archived ? "Galeria (0)" : "Adicionar imagens";
  const appLabel = appearances.isLoading
    ? "Aparições…"
    : appearances.error ? "Aparições (!)" : `Aparições (${appearances.items.length})`;

  return (
    <div className={styles.narrowShortcuts} role="group" aria-label="Atalhos de referência">
      <Button type="button" variant="outline" className="min-h-8 px-2.5 text-xs"
        aria-expanded={activePanel === "gallery"}
        onClick={(event) => dossier.togglePanel("gallery", event.currentTarget)}>
        <ImageIcon size={14} aria-hidden="true" />{galleryLabel}
      </Button>
      <Button type="button" variant="outline" className="min-h-8 px-2.5 text-xs"
        aria-expanded={activePanel === "appearances"}
        onClick={(event) => dossier.togglePanel("appearances", event.currentTarget)}>
        <BookOpen size={14} aria-hidden="true" />{appLabel}
      </Button>
      <Button type="button" variant="outline" className="min-h-8 px-2.5 text-xs"
        aria-expanded={activePanel === "relations"}
        onClick={(event) => dossier.togglePanel("relations", event.currentTarget)}>
        <Link2 size={14} aria-hidden="true" />Vínculos ({relations.length})
      </Button>
    </div>
  );
}
