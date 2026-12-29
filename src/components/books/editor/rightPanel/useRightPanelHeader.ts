import { useLayoutEffect, useRef, useState } from "react";
import type { EditorRightTab } from "../useEditorRightPanelState";

export const RIGHT_PANEL_TABS: { id: EditorRightTab; label: string }[] = [
  { id: "chapters", label: "Capítulos" },
  { id: "review", label: "Revisão" },
  { id: "versions", label: "Histórico" },
];

export const CLOSE_TITLES: Record<EditorRightTab, string> = {
  chapters: "Recolher barra lateral",
  review: "Fechar painel de revisão",
  versions: "Fechar histórico",
};

export const REOPEN_TITLES: Record<EditorRightTab, string> = {
  chapters: "Abrir lista de capítulos",
  review: "Abrir painel de revisão",
  versions: "Abrir histórico de versões",
};

export const RIGHT_PANEL_ARIA_LABELS: Record<EditorRightTab, string> = {
  chapters: "Capítulos",
  review: "Revisão do capítulo",
  versions: "Histórico de versões",
};

export function useRightPanelHeader(activeTab: EditorRightTab, onSelectTab: (tab: EditorRightTab) => void) {
  const headerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<EditorRightTab, HTMLButtonElement | null>>>({});
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => setCompact(el.clientWidth < 312);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onTabKeyDown = (event: React.KeyboardEvent, index: number) => {
    let nextIndex: number;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % RIGHT_PANEL_TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + RIGHT_PANEL_TABS.length) % RIGHT_PANEL_TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = RIGHT_PANEL_TABS.length - 1;
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectTab(RIGHT_PANEL_TABS[index].id);
      return;
    } else return;
    event.preventDefault();
    const next = RIGHT_PANEL_TABS[nextIndex].id;
    onSelectTab(next);
    tabRefs.current[next]?.focus();
  };

  return { headerRef, tabRefs, compact, onTabKeyDown, activeTab };
}
