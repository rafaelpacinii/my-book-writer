import { useLayoutEffect, useRef, type RefObject } from "react";

export function useRightPanelCollapseFocus(options: {
  isOpen: boolean;
  isMounted: boolean;
  asideRef: RefObject<HTMLElement | null>;
  expandButtonRef: RefObject<HTMLButtonElement | null>;
}) {
  const { isOpen, isMounted, asideRef, expandButtonRef } = options;
  const hadFocusInsideRef = useRef(false);
  const wasOpenRef = useRef(isOpen);

  useLayoutEffect(() => {
    const closingNow = wasOpenRef.current && !isOpen;
    wasOpenRef.current = isOpen;
    if (closingNow && asideRef.current?.contains(document.activeElement)) {
      hadFocusInsideRef.current = true;
    }
    if (!isMounted && hadFocusInsideRef.current) {
      hadFocusInsideRef.current = false;
      expandButtonRef.current?.focus();
    }
  }, [isOpen, isMounted, asideRef, expandButtonRef]);
}
