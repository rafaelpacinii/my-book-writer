import { useRef, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useWorkspaceScroll } from "@/hooks/useWorkspaceScroll";
import { useWorkspaceNavigation } from "@/hooks/useWorkspaceNavigation";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { useCodexOverlayMode } from "@/hooks/useCodexOverlayMode";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { useMobileViewport } from "@/hooks/useMobileViewport";
import { AppSidebar } from "@/components/shared/AppSidebar";
import { ContextualCodexPanel } from "@/components/codex/panel/ContextualCodexPanel";

export function AppShell({ children }: { children: ReactNode }) {
  const mainRef = useWorkspaceScroll();
  const contentRef = useRef<HTMLDivElement>(null);
  const menu = useWorkspaceNavigation();
  const isMobile = useMobileViewport();
  const panel = useCodexPanel();
  const { pathname } = useLocation();
  const isStudio = /^\/(books\/(editor|preview|versions)|library|codex(\/(sheet|editor|timeline))?)$/.test(pathname);
  const canHostShellCodex = panel.canOpenCodex && !panel.isEditorRoute && !panel.isExpandedRoute;
  const showShellCodex = panel.isOpen && canHostShellCodex;
  const overlay = useCodexOverlayMode(contentRef, showShellCodex, panel.panelWidth);
  const navMotion = useSidePanelMotion({
    isOpen: isMobile && menu.isOpen,
    side: "left",
    mode: "overlay",
    routeKey: pathname,
  });
  const navMounted = isMobile && navMotion.isMounted;

  return (
    <div className="workspace-shell flex overflow-hidden text-foreground">
      <a href="#main-content" className="sr-only z-50 rounded bg-surface p-3 focus:not-sr-only focus:fixed">
        Ir para o conteúdo
      </a>
      {navMounted && (
        <div data-panel-scrim="true" data-panel-state={navMotion.state}
          className="fixed inset-0 z-40 bg-black/40 min-[700px]:hidden" onClick={menu.close} />
      )}
      <div id="workspace-navigation" ref={menu.dialogRef}
        data-open={navMounted}
        className="workspace-navigation"
        onTransitionEnd={isMobile ? navMotion.onTransitionEnd : undefined}
        data-side-panel={isMobile ? "left" : undefined}
        data-panel-state={isMobile ? navMotion.state : undefined}
        data-panel-mode={isMobile ? "overlay" : undefined}
        inert={isMobile && !menu.isOpen ? true : undefined}
        role={menu.isOpen ? "dialog" : undefined} aria-modal={menu.isOpen || undefined}
        aria-label={menu.isOpen ? "Menu principal" : undefined} tabIndex={-1}
      >
        <AppSidebar onNavigate={menu.close} />
      </div>
      <div ref={contentRef} className="workspace-content relative flex min-w-0 flex-1 overflow-hidden" inert={menu.isOpen}>
        {canHostShellCodex && <ContextualCodexPanel side="left" panel={panel} isOpen={showShellCodex} overlay={overlay} />}
        <main ref={mainRef} id="main-content" tabIndex={-1} inert={showShellCodex && overlay}
          className={isStudio ? "workspace-studio flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "workspace-main min-h-0 min-w-0 flex-1 overflow-y-auto"}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
