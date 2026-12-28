import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { CodexScopeTree } from "./CodexScopeTree";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

interface Props {
  panel: CodexPanelStore;
  open: boolean;
  onToggle: (next: boolean) => void;
}

export function CodexScopePicker({ panel, open, onToggle }: Props) {
  const [filter, setFilter] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const tree = panel.tree;
  const label = panel.effectiveCoverage && tree
    ? findName(tree.root, panel.effectiveCoverage.kind, panel.effectiveCoverage.id) ?? tree.default_coverage.label
    : panel.projectName ?? "Projeto";
  const subtitle = panel.ownerLabel && panel.ownerLabel !== label ? panel.ownerLabel : tree?.owner.is_archived ? "Arquivado" : "Acervo próprio";

  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => onToggle(!open)} className={styles.scopeButton}>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-foreground">{label}</div>
          <div className="truncate text-[11px] text-muted">{subtitle}</div>
        </div>
        <ChevronDown size={15} aria-hidden="true" className={`shrink-0 text-muted ${open ? "rotate-180" : ""}`} />
      </button>
      {open && tree && (
        <div role="dialog" aria-label="Exibir fichas de" className={styles.scopePopover}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-muted">Exibir fichas de</span>
            {panel.isManualCoverage && (
              <button type="button" onClick={() => { panel.resetCoverage(); onToggle(false); }}
                className="text-[11px] font-semibold text-primary hover:underline">
                Automático
              </button>
            )}
          </div>
          <label className="relative flex items-center">
            <Search size={13} aria-hidden="true" className="pointer-events-none absolute left-2 text-muted" />
            <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar obras..." aria-label="Filtrar abrangência"
              className="h-8 w-full rounded-md border border-control-border bg-background pl-7 pr-2 text-xs" />
          </label>
          <CodexScopeTree node={tree.root} depth={0} filter={filter} collapsed={collapsed}
            selectedKind={panel.effectiveCoverage?.kind} selectedId={panel.effectiveCoverage?.id}
            onToggle={(id) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }))}
            onSelect={(kind, id) => { panel.setCoverage(kind, id); onToggle(false); }} />
        </div>
      )}
    </>
  );
}

function findName(node: NonNullable<CodexPanelStore["tree"]>["root"], kind: string, id: string): string | null {
  if (node.kind === kind && node.id === id) return node.name;
  for (const child of node.children) {
    const found = findName(child, kind, id);
    if (found) return found;
  }
  return null;
}
