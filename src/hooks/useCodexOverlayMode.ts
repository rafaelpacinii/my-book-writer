import { useLayoutEffect, useState, type RefObject } from "react";

const MIN_CONTENT_WIDTH = 560;

export function useCodexOverlayMode(
  containerRef: RefObject<HTMLElement | null>,
  open: boolean,
  panelWidth: number,
  reservedWidth = 0,
): boolean {
  const [overlay, setOverlay] = useState(false);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !open) { setOverlay(false); return; }
    const update = () => setOverlay(el.clientWidth - panelWidth - reservedWidth < MIN_CONTENT_WIDTH);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, open, panelWidth, reservedWidth]);

  return overlay;
}
