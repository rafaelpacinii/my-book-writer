import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";

export function useWorkspaceScroll() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return mainRef;
}
