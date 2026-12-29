import { useLayoutEffect, useRef, useState } from "react";
import type { TitleBarCrumb } from "@/types/navigation";

export interface CompactCrumbsResult {
  navRef: React.RefObject<HTMLElement | null>;
  listRef: React.RefObject<HTMLOListElement | null>;
  leading: TitleBarCrumb[];
  hidden: TitleBarCrumb[];
  trailing: TitleBarCrumb[];
}

export function useCompactCrumbs(crumbs: TitleBarCrumb[]): CompactCrumbsResult {
  const navRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const lastNavWidthRef = useRef(0);
  const [collapseLevel, setCollapseLevel] = useState(0);
  const key = crumbs.map((c) => `${c.label}:${c.href ?? ""}`).join("|");

  useLayoutEffect(() => {
    setCollapseLevel(0);
    lastNavWidthRef.current = navRef.current?.clientWidth ?? 0;
  }, [key]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const list = listRef.current;
    if (!nav || !list || crumbs.length <= 3) return;

    const maxLevel = Math.max(0, crumbs.length - 3);
    const width = nav.clientWidth;
    if (lastNavWidthRef.current === 0) lastNavWidthRef.current = width;
    if (list.scrollWidth > width + 1 && collapseLevel < maxLevel) {
      setCollapseLevel((prev) => Math.min(maxLevel, prev + 1));
    }

    const observer = new ResizeObserver(() => {
      const nextWidth = nav.clientWidth;
      const grew = nextWidth > lastNavWidthRef.current + 4;
      lastNavWidthRef.current = nextWidth;
      if (grew && collapseLevel > 0) {
        setCollapseLevel(0);
        return;
      }
      if (list.scrollWidth > nextWidth + 1 && collapseLevel < maxLevel) {
        setCollapseLevel((prev) => Math.min(maxLevel, prev + 1));
      }
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [crumbs.length, collapseLevel, key]);

  if (collapseLevel === 0 || crumbs.length <= 3) {
    return { navRef, listRef, leading: crumbs, hidden: [], trailing: [] };
  }
  const hiddenCount = Math.min(collapseLevel, crumbs.length - 3);
  return {
    navRef,
    listRef,
    leading: [crumbs[0]],
    hidden: crumbs.slice(1, 1 + hiddenCount),
    trailing: crumbs.slice(1 + hiddenCount),
  };
}
