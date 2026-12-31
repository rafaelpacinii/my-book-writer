import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { PageContent } from "@/components/shared/PageContent";
import { CodexHeader } from "@/components/codex/CodexHeader";
import { CodexExpandedTopBar } from "@/components/codex/CodexExpandedTopBar";
import { CodexSectionNav } from "./CodexSectionNav";
import { CodexWorkspaceControls } from "@/components/codex/CodexWorkspaceControls";
import { CodexNavigation } from "@/components/codex/CodexNavigation";
import { CodexCreateDialog } from "@/components/codex/CodexCreateDialog";
import { CodexDraftResumeBanner } from "@/components/codex/CodexDraftResumeBanner";
import { SheetEditingProvider } from "@/components/codex/sheet/SheetEditingProvider";
import { CodexWorkspaceContext } from "@/lib/codex/workspace";
import { useCodexHub } from "@/hooks/useCodexHub";
import { useCodexPanels } from "@/hooks/useCodexPanels";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { contextKey } from "@/utils/codexHub";
import styles from "@/components/codex/codexStudio.module.css";

export function CodexWorkspace({ children }: { children: ReactNode }) {
  return <SheetEditingProvider backHref="/codex"><WorkspaceContent>{children}</WorkspaceContent></SheetEditingProvider>;
}

function WorkspaceContent({ children }: { children: ReactNode }) {
  const hub = useCodexHub();
  const { pathname } = useLocation();
  const selectionKey = `${hub.context ? contextKey(hub.context) : "none"}:${hub.kind}`;
  const view = useCodexPanels(hub.selectedId, `${selectionKey}:${hub.section}:${hub.search}:${hub.view}`);
  const listMotion = useSidePanelMotion({ isOpen: view.listOpen, side: "left", mode: "fixed", routeKey: `${pathname}:${hub.selectedId ?? ""}` });
  const isNewRoute = pathname === "/codex/new";

  return (
    <CodexWorkspaceContext.Provider value={hub}>
      <PageContent className={styles.workspace}>
        <p role="status" className="sr-only">{hub.announcement}</p>
        {hub.isDirectory ? (
          <Navigate to="/library" replace />
        ) : isNewRoute ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        ) : hub.selectedId ? (
          <>
            <CodexWorkspaceControls hub={hub} listOpen={view.listOpen} toggleList={view.toggleList} />
            <div className={styles.studio} data-selected="true"
              data-list-open={view.listOpen} data-list-mounted={listMotion.isMounted}>
              <CodexNavigation hub={hub} filtersOpen={view.filtersOpen} toggleFilters={view.toggleFilters}
                panelAttrs={listMotion.panelAttrs} onTransitionEnd={listMotion.onTransitionEnd} />
              <section ref={view.detailRef} className={styles.detail} onScroll={view.rememberScroll}
                aria-label="Conteúdo da ficha" data-codex-detail tabIndex={0}>{children}</section>
            </div>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-catalog-view={hub.view}>
            <CodexExpandedTopBar hub={hub} />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
              <CodexSectionNav hub={hub} />
              <div className={styles.main + " flex-1"}>
                <div className={styles.header}><CodexHeader hub={hub} /><CodexDraftResumeBanner scope={hub.scope} archived={Boolean(hub.context?.is_archived)} /></div>
                <section ref={view.detailRef} className={styles.detail} onScroll={view.rememberScroll}
                  aria-label="Catálogo do Códice" data-codex-detail tabIndex={0}>{children}</section>
              </div>
            </div>
          </div>
        )}
        {hub.creating && hub.scope && hub.canCreate && (
          <CodexCreateDialog key={selectionKey} scope={hub.scope} kind={hub.kind} types={hub.types}
            contextName={hub.context?.name ?? ""} onClose={() => hub.setCreating(false)} onCreated={hub.created} />
        )}
      </PageContent>
    </CodexWorkspaceContext.Provider>
  );
}
