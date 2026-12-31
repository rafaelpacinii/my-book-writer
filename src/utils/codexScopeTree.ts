import type { CodexContextTreeNode } from "@/types/codex";

export function findCodexScopeName(node: CodexContextTreeNode, kind: string, id: string): string | null {
  if (node.kind === kind && node.id === id) return node.name;
  for (const child of node.children) {
    const found = findCodexScopeName(child, kind, id);
    if (found) return found;
  }
  return null;
}
