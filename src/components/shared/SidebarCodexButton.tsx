import { useId } from "react";
import { BookMarked } from "lucide-react";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import { useSidebarTooltip } from "@/hooks/useSidebarTooltip";
import { SidebarTooltip } from "@/components/shared/SidebarTooltip";

const DISABLED_MSG = "Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.";

export function SidebarCodexButton({ onNavigate }: { onNavigate: () => void }) {
  const panel = useCodexPanel();
  const hintId = useId();
  const enabled = panel.canOpenCodex;
  const active = panel.isOpen || panel.isExpandedRoute;
  const label = !enabled
    ? DISABLED_MSG
    : panel.isExpandedRoute
      ? "Voltar ao projeto"
      : panel.needsProjectChoice
        ? "Escolher um projeto para consultar o Códice"
        : `Consultar o Códice de ${panel.projectName ?? "projeto"}`;
  const tooltip = useSidebarTooltip({ always: true });

  return (
    <>
      <button type="button" data-sidebar-item data-codex-trigger data-motion="nav"
        aria-label="Códice"
        data-codex-active={active || undefined}
        aria-disabled={!enabled || undefined}
        aria-expanded={enabled ? active : undefined}
        aria-controls={enabled && !panel.isExpandedRoute ? "contextual-codex-panel" : undefined}
        aria-describedby={!enabled ? hintId : (tooltip.position ? tooltip.id : undefined)}
        onClick={(event) => panel.toggleFromSidebar(event.currentTarget, enabled ? onNavigate : undefined)}
        onMouseEnter={tooltip.show} onMouseLeave={tooltip.hide}
        onFocus={tooltip.show} onBlur={() => { tooltip.hide(); panel.setDisabledHintOpen(false); }}
        className="workspace-nav-link min-w-0 w-full text-left"
      >
        <BookMarked className="h-5 w-5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
        <span data-sidebar-expanded className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate">Códice</span>
          {enabled && panel.projectName && (
            <span className="truncate text-[11px] font-normal text-muted">{panel.projectName}</span>
          )}
        </span>
      </button>
      {!enabled && <span id={hintId} className="sr-only">{DISABLED_MSG}</span>}
      {!enabled && panel.disabledHintOpen && (
        <p role="status" data-sidebar-expanded className="mx-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] leading-snug text-muted">
          {DISABLED_MSG}
        </p>
      )}
      <SidebarTooltip id={tooltip.id} label={label} position={tooltip.position} />
    </>
  );
}
