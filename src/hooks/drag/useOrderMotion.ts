import { useLayoutEffect, useRef, type RefObject } from "react";

export function useOrderMotion(
  container: RefObject<HTMLDivElement | null>,
  active: string | undefined,
  signature: string,
) {
  const previous = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const bounds = root.getBoundingClientRect();
    const next = new Map<string, { x: number; y: number }>();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const node of root.querySelectorAll<HTMLElement>(":scope > [data-drag-id]")) {
      const id = node.dataset.dragId!;
      const current = node.getBoundingClientRect();
      const running = node.getAnimations().filter(animation => animation.id === "mbw-drag-order");
      running.forEach(animation => animation.cancel());
      const rect = node.getBoundingClientRect();
      const position = { x: rect.x - bounds.x + root.scrollLeft, y: rect.y - bounds.y + root.scrollTop };
      next.set(id, position);
      const from = previous.current.get(id);
      if (!active || id === active || !from || reduced) continue;
      const x = from.x - position.x + current.x - rect.x;
      const y = from.y - position.y + current.y - rect.y;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      node.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
        { id: "mbw-drag-order", duration: 120, easing: "cubic-bezier(.16, 1, .3, 1)" });
    }
    previous.current = next;
  }, [active, container, signature]);
}
