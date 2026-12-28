import { useRef, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useWorkspaceScroll } from "@/hooks/useWorkspaceScroll";
import { useWorkspaceNavigation } from "@/hooks/useWorkspaceNavigation";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { useCodexOverlayMode } from "@/hooks/useCodexOverlayMode";
import { AppSidebar } from "@/components/shared/AppSidebar";
import { ContextualCodexPanel } from "@/components/codex/panel/ContextualCodexPanel";

export function AppShell({ children }: { children: ReactNode }) {
  const mainRef = useWorkspaceScroll();
  const contentRef = useRef<HTMLDivElement>(null);
  const menu = useWorkspaceNavigation();
  const panel = useCodexPanel();
  const { pathname } = useLocation();
  const isStudio = /^\/(books\/(editor|preview|versions)|library|codex(\/(sheet|editor|timeline))?)$/.test(pathname);
  const showShellCodex = panel.isOpen && Boolean(panel.activeProject) && !panel.isEditorRoute && !panel.isExpandedRoute;
  const overlay = useCodexOverlayMode(contentRef, showShellCodex, panel.panelWidth);

  return (
    <div className="workspace-shell flex overflow-hidden text-foreground">
      <a href="#main-content" className="sr-only z-50 rounded bg-surface p-3 focus:not-sr-only focus:fixed">
        Ir para o conteúdo
      </a>
      {menu.isOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 min-[700px]:hidden" onClick={menu.close} />
      )}
      <div id="workspace-navigation" ref={menu.dialogRef} data-open={menu.isOpen} className="workspace-navigation"
        role={menu.isOpen ? "dialog" : undefined} aria-modal={menu.isOpen || undefined}
        aria-label={menu.isOpen ? "Menu principal" : undefined} tabIndex={-1}
      >
        <AppSidebar onNavigate={menu.close} />
      </div>
      <div ref={contentRef} className="workspace-content relative flex min-w-0 flex-1 overflow-hidden" inert={menu.isOpen}>
        <main ref={mainRef} id="main-content" tabIndex={-1} inert={showShellCodex && overlay}
          className={isStudio ? "workspace-studio flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" : "workspace-main min-h-0 min-w-0 flex-1 overflow-y-auto"}
        >
          {children}
        </main>
        {showShellCodex && <ContextualCodexPanel panel={panel} overlay={overlay} />}
      </div>
    </div>
  );
}
