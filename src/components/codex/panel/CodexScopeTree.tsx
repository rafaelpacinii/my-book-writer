import { Check, ChevronDown, ChevronRight } from "lucide-react";
import type { CodexContextTreeNode, CodexProjectKind } from "@/types/codex";
import { normalizeCodexSearch } from "@/utils/codexHub";
import styles from "./codexPanel.module.css";

interface Props {
  node: CodexContextTreeNode;
  depth: number;
  filter: string;
  collapsed: Record<string, boolean>;
  selectedKind?: CodexProjectKind;
  selectedId?: string;
  onToggle: (id: string) => void;
  onSelect: (kind: CodexProjectKind, id: string) => void;
}

export function CodexScopeTree(props: Props) {
  const { node, depth, filter, collapsed, selectedKind, selectedId, onToggle, onSelect } = props;
  const needle = normalizeCodexSearch(filter.trim());
  const isMatch = !needle || normalizeCodexSearch(node.name).includes(needle);
  const matchingChildren = node.children.filter((c) => {
    if (!needle) return true;
    return normalizeCodexSearch(c.name).includes(needle)
      || c.children.some((sub) => normalizeCodexSearch(sub.name).includes(needle));
  });
  if (!isMatch && matchingChildren.length === 0) return null;

  const isSelected = selectedKind === node.kind && selectedId === node.id;
  const isCollapsed = Boolean(collapsed[node.id]) && !needle;
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div className="flex items-center gap-0.5" style={{ paddingLeft: `${depth * 14}px` }}>
        {hasChildren ? (
          <button type="button" onClick={() => onToggle(node.id)}
            aria-label={isCollapsed ? `Expandir ${node.name}` : `Recolher ${node.name}`}
            className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded text-muted hover:bg-surface-hover">
            {isCollapsed ? <ChevronRight size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>
        ) : <span className="w-5 shrink-0" />}
        <button type="button" aria-pressed={isSelected} onClick={() => onSelect(node.kind, node.id)}
          className={styles.treeRow}>
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <span className="truncate">{node.name}</span>
            {isSelected && <Check size={13} aria-hidden="true" className="shrink-0" />}
          </span>
          <span className="shrink-0 text-[11px] tabular-nums opacity-80">{node.entity_count}</span>
        </button>
      </div>
      {hasChildren && !isCollapsed && matchingChildren.map((child) => (
        <CodexScopeTree key={`${child.kind}:${child.id}`} node={child} depth={depth + 1}
          filter={filter} collapsed={collapsed} selectedKind={selectedKind} selectedId={selectedId}
          onToggle={onToggle} onSelect={onSelect} />
      ))}
    </div>
  );
}
