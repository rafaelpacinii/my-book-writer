import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IdentityForm } from "@/components/codex/sheet/IdentityForm";
import { Gallery } from "@/components/codex/sheet/Gallery";
import { EntityAppearancesCard } from "@/components/codex/sheet/EntityAppearancesCard";
import { SheetRelationsCard } from "@/components/codex/sheet/SheetRelationsCard";
import type { CodexDossierState } from "@/hooks/useCodexDossier";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  archived: boolean;
  dossier: CodexDossierState;
}

const LABELS = {
  identity: "Painel de identidade",
  gallery: "Painel da galeria",
  appearances: "Painel de aparições",
  relations: "Painel de vínculos",
} as const;

export function SheetLocalDrawer({ sheet, scope, archived, dossier }: Props) {
  if (dossier.activePanel === "none") return null;

  return (
    <div role="region" aria-label={LABELS[dossier.activePanel]}
      className="flex flex-col gap-3 rounded-xl border border-primary/50 bg-surface p-4">
      <div className="flex items-center justify-end">
        <Button type="button" variant="ghost" className="min-h-8 px-2.5 text-xs" onClick={dossier.closePanel}>
          <X size={14} aria-hidden="true" />Fechar painel
        </Button>
      </div>
      {dossier.activePanel === "identity" && (
        <IdentityForm form={dossier.identity} archived={archived} />
      )}
      {dossier.activePanel === "gallery" && (
        <Gallery sheet={sheet} scope={scope} archived={archived} gallery={dossier.gallery} />
      )}
      {dossier.activePanel === "appearances" && (
        <EntityAppearancesCard state={dossier.appearances} />
      )}
      {dossier.activePanel === "relations" && (
        <SheetRelationsCard scope={scope} relations={dossier.relations}
          isLoading={dossier.catalog.isLoading} error={dossier.catalog.error}
          onRetry={() => void dossier.catalog.refresh()} />
      )}
    </div>
  );
}
