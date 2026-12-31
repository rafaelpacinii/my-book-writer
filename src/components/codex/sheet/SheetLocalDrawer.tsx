import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { X } from "lucide-react";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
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

type PanelName = keyof typeof LABELS;

export function SheetLocalDrawer({ sheet, scope, archived, dossier }: Props) {
  const { pathname } = useLocation();
  const isOpen = dossier.activePanel !== "none";
  const [renderedPanel, setRenderedPanel] = useState<PanelName | null>(
    dossier.activePanel === "none" ? null : dossier.activePanel,
  );
  const motion = useSidePanelMotion({ isOpen, side: "top", mode: "fixed", routeKey: pathname });

  useEffect(() => {
    if (dossier.activePanel !== "none") setRenderedPanel(dossier.activePanel);
  }, [dossier.activePanel]);

  const active = dossier.activePanel === "none" ? renderedPanel : dossier.activePanel;
  if (!motion.isMounted || !active) return null;

  return (
    <div role="region" aria-label={LABELS[active]} onTransitionEnd={motion.onTransitionEnd}
      {...motion.panelAttrs}
      className="flex flex-col gap-3 rounded-xl border border-primary/50 bg-surface p-4">
      <div className="flex items-center justify-end">
        <Button type="button" variant="ghost" className="min-h-8 px-2.5 text-xs" onClick={dossier.closePanel}>
          <X size={14} aria-hidden="true" />Fechar painel
        </Button>
      </div>
      {active === "identity" && <IdentityForm form={dossier.identity} archived={archived} />}
      {active === "gallery" && <Gallery sheet={sheet} scope={scope} archived={archived} gallery={dossier.gallery} mode={archived ? "archived" : dossier.editingFields ? "edit" : "read"} />}
      {active === "appearances" && <EntityAppearancesCard state={dossier.appearances} />}
      {active === "relations" && (
        <SheetRelationsCard scope={scope} relations={dossier.relations}
          isLoading={dossier.catalog.isLoading} error={dossier.catalog.error}
          onRetry={() => void dossier.catalog.refresh()} />
      )}
    </div>
  );
}
