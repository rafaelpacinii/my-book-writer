export type SelectionDirection = "forward" | "backward" | "none";

export interface SelectionOffsets {
  start: number;
  end: number;
  direction: SelectionDirection;
}

export function computeSelectionDirection(start: number, end: number): SelectionDirection {
  return start === end ? "none" : start < end ? "forward" : "backward";
}

export function mapGlobalOffsetToSpan(
  lengths: number[],
  targetOffset: number,
): { index: number; offset: number } | null {
  if (targetOffset < 0 || lengths.length === 0) return null;
  let traversed = 0;
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i];
    if (targetOffset <= traversed + len) {
      return { index: i, offset: targetOffset - traversed };
    }
    traversed += len;
  }
  return null;
}

export function getTextLength(root: HTMLElement): number {
  return (root.textContent ?? "").length;
}

function pointToGlobalOffset(root: HTMLElement, targetNode: Node, targetOffset: number): number | null {
  if (!root.contains(targetNode)) return null;
  if (targetNode === root && targetOffset === 0) return 0;
  try {
    const range = document.createRange();
    range.selectNodeContents(root);
    range.setEnd(targetNode, targetOffset);
    return range.toString().length;
  } catch {
    return null;
  }
}

export function captureSelectionOffsets(
  root: HTMLElement,
  selection: Selection | null,
): SelectionOffsets | null {
  if (!selection || !selection.anchorNode || !selection.focusNode) return null;
  const start = pointToGlobalOffset(root, selection.anchorNode, selection.anchorOffset);
  const end = pointToGlobalOffset(root, selection.focusNode, selection.focusOffset);
  if (start === null || end === null) return null;
  return { start, end, direction: computeSelectionDirection(start, end) };
}

function globalOffsetToPoint(
  root: HTMLElement,
  targetOffset: number,
): { node: Text; offset: number } | null {
  if (targetOffset < 0) return null;
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current instanceof Text) nodes.push(current);
    current = walker.nextNode();
  }
  const hit = mapGlobalOffsetToSpan(nodes.map((n) => n.length), targetOffset);
  return hit ? { node: nodes[hit.index], offset: hit.offset } : null;
}

export function applySelectionOffsets(
  root: HTMLElement,
  selection: Selection | null,
  start: number,
  end: number,
): boolean {
  if (!selection) return false;
  const anchor = globalOffsetToPoint(root, start);
  const focus = globalOffsetToPoint(root, end);
  if (!anchor || !focus) return false;
  try {
    selection.setBaseAndExtent(anchor.node, anchor.offset, focus.node, focus.offset);
    return true;
  } catch {
    return false;
  }
}
