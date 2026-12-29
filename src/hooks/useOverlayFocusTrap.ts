import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "button:not(:disabled)",
  "a[href]",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex="0"]',
].join(", ");

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((element) => !element.closest("[inert]") && element.getClientRects().length > 0);
}

export function useOverlayFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  options?: { restoreFocus?: boolean; fallbackFocus?: () => void },
) {
  const restoreFocus = options?.restoreFocus ?? true;
  const fallbackRef = useRef(options?.fallbackFocus);
  useEffect(() => { fallbackRef.current = options?.fallbackFocus; }, [options?.fallbackFocus]);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (!container.contains(document.activeElement)) {
      (getVisibleFocusables(container)[0] ?? container).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      if (document.querySelector('[role="dialog"]')) return;
      const items = getVisibleFocusables(container);
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (!restoreFocus) return;
      const activeNow = document.activeElement;
      const shouldRestore = !activeNow || activeNow === document.body || container.contains(activeNow);
      if (!shouldRestore) return;
      if (previous && previous.isConnected && !previous.closest("[inert]")) {
        previous.focus();
      } else {
        fallbackRef.current?.();
      }
    };
  }, [active, containerRef, restoreFocus]);
}
