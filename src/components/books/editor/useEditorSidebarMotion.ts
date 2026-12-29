import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";

export function useEditorSidebarMotion(isOpen: boolean) {
  const { pathname } = useLocation();
  const asideRef = useRef<HTMLElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const hadFocusInsideRef = useRef(false);
  const wasOpenRef = useRef(isOpen);

  const motion = useSidePanelMotion({
    isOpen,
    side: "left",
    mode: "fixed",
    routeKey: pathname,
  });

  useLayoutEffect(() => {
    const closingNow = wasOpenRef.current && !isOpen;
    wasOpenRef.current = isOpen;
    if (closingNow && asideRef.current?.contains(document.activeElement)) {
      hadFocusInsideRef.current = true;
    }
    if (!motion.isMounted && hadFocusInsideRef.current) {
      hadFocusInsideRef.current = false;
      expandButtonRef.current?.focus();
    }
  }, [isOpen, motion.isMounted]);

  return { asideRef, expandButtonRef, motion };
}
