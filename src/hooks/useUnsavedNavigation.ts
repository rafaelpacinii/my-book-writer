import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { useInternalLinkNavigation } from "@/hooks/useInternalLinkNavigation";

export function useUnsavedNavigation(isDirty: boolean, fallbackHref: string) {
  const go = useNavigate();
  const [destination, setDestination] = useState<{ proceed: () => void } | null>(null);
  const requestNavigation = useCallback((href: string, proceed = () => { void go(href); }) => {
    if (isDirty) setDestination({ proceed });
    else proceed();
  }, [isDirty, go]);
  useInternalLinkNavigation(isDirty, requestNavigation);

  return {
    isOpen: destination !== null,
    requestNavigation,
    close: () => setDestination(null),
    cancel: () => requestNavigation(fallbackHref),
    confirm: () => {
      const proceed = destination?.proceed ?? (() => { void go(fallbackHref); });
      setDestination(null);
      proceed();
    },
  };
}
