import { Archive } from "lucide-react";
import { DiscardChangesModal } from "@/components/books/settings/DiscardChangesModal";
import { SheetHeaderSummary } from "@/components/codex/sheet/SheetHeaderSummary";
import { SheetNarrowShortcuts } from "@/components/codex/sheet/SheetNarrowShortcuts";
import { SheetLocalDrawer } from "@/components/codex/sheet/SheetLocalDrawer";
import { SheetFields } from "@/components/codex/sheet/SheetFields";
import { SheetGalleryPreview } from "@/components/codex/sheet/SheetGalleryPreview";
import { EntityAppearancesCard } from "@/components/codex/sheet/EntityAppearancesCard";
import { SheetRelationsCard } from "@/components/codex/sheet/SheetRelationsCard";
import { useCodexDossier } from "@/hooks/useCodexDossier";
import styles from "@/components/codex/sheet/dossier.module.css";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export function SheetContent({ sheet, scope, archived }: {
  sheet: CodexSheet; scope: CodexScopeInput; archived: boolean;
}) {
  const dossier = useCodexDossier(scope, sheet, archived);
  const galleryMode = archived ? "archived" : dossier.editingFields ? "edit" : "read";

  return (
    <div className={styles.dossierWrap}>
      {archived && (
        <p className="flex items-center gap-2 rounded-lg bg-surface-hover p-3 text-sm text-muted">
          <Archive size={16} aria-hidden="true" />Códice arquivado. Esta ficha está disponível apenas para consulta.
        </p>
      )}
      <SheetHeaderSummary sheet={sheet} scope={scope} archived={archived} dossier={dossier} />
      <SheetNarrowShortcuts imageCount={sheet.images.length} archived={archived} dossier={dossier} />
      <SheetLocalDrawer sheet={sheet} scope={scope} archived={archived} dossier={dossier} />
      <div className={styles.dossierColumns}>
        <SheetFields sheet={sheet} scope={scope} editor={dossier.editor}
          editing={dossier.editingFields} showEmpty={dossier.showEmptyCategories}
          onToggleEmpty={dossier.toggleEmptyCategories}
          onToggleEditing={dossier.toggleEditingFields}
          onSaveFields={dossier.saveAndExitEditing}
          entities={dossier.catalog.entities} />
        <aside className={styles.referenceRail} aria-label="Referências da ficha">
          {dossier.activePanel !== "gallery" && (
            <SheetGalleryPreview sheet={sheet} scope={scope} archived={archived} dossier={dossier} mode={galleryMode} />
          )}
          {dossier.activePanel !== "appearances" && <EntityAppearancesCard state={dossier.appearances} />}
          {dossier.activePanel !== "relations" && (
            <SheetRelationsCard scope={scope} relations={dossier.relations}
              isLoading={dossier.catalog.isLoading} error={dossier.catalog.error}
              onRetry={() => void dossier.catalog.refresh()} />
          )}
        </aside>
      </div>
      <DiscardChangesModal isOpen={dossier.confirmCancelEdit} onClose={dossier.closeCancelEdit}
        onDiscard={dossier.confirmDiscardEdit} />
    </div>
  );
}
