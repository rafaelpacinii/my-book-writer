import { useLayoutEffect, useRef } from "react";

// Keep the same editing surface mounted when the reference panel covers it.
export function usePanelOverlay(open: boolean, threshold: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const surface = ref.current;
    const workspace = surface?.parentElement;
    if (!surface || !workspace || !open) return;
    function update() {
      if (surface && workspace) surface.inert = workspace.clientWidth < threshold;
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(workspace);
    return () => {
      observer.disconnect();
      surface.inert = false;
    };
  }, [open, threshold]);
  return ref;
}
