import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { useOverlayFocusTrap } from "@/hooks/useOverlayFocusTrap";
import { EditorRightPanelHeader } from "./EditorRightPanelHeader";
import { EditorRightPanelCollapsed } from "./EditorRightPanelCollapsed";
import { EditorRightPanelBody } from "./EditorRightPanelBody";
import { useRightPanelCollapseFocus } from "./useRightPanelCollapseFocus";
import { RIGHT_PANEL_ARIA_LABELS } from "./useRightPanelHeader";
import type { EditorRightPanelController } from "../useEditorRightPanelState";
import type { useChapterEditor } from "../useChapterEditor";
import type { useReview } from "@/hooks/useReview";
import type { useChapterVersions } from "@/hooks/useChapterVersions";
import styles from "./editorRightPanel.module.css";

interface Props {
  controller: EditorRightPanelController;
  ed: ReturnType<typeof useChapterEditor>;
  rev: ReturnType<typeof useReview>;
  ver: ReturnType<typeof useChapterVersions>;
  bookId: string;
  chapterId: string;
  overlay: boolean;
  suppressed?: boolean;
  inertBehindOverlay?: boolean;
}

export function EditorRightPanel({ controller, ed, rev, ver, bookId, chapterId, overlay, suppressed = false, inertBehindOverlay = false }: Props) {
  const { pathname } = useLocation();
  const asideRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const motion = useSidePanelMotion({ isOpen: controller.isOpen && !suppressed, side: "right", mode: overlay ? "overlay" : "fixed", routeKey: pathname });
  useOverlayFocusTrap(controller.isOpen && !suppressed && motion.effectiveMode === "overlay", asideRef, { restoreFocus: false });
  useRightPanelCollapseFocus({ isOpen: controller.isOpen && !suppressed, isMounted: motion.isMounted, asideRef, expandButtonRef: controller.expandButtonRef });

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = controller.getScroll(controller.activeTab);
  }, [controller]);

  if (!motion.isMounted) {
    if (suppressed) return null;
    return <EditorRightPanelCollapsed lastTab={controller.activeTab} buttonRef={controller.expandButtonRef} onReopen={controller.reopenLastView} onOpenTab={controller.openTab} />;
  }

  const isOverlay = motion.effectiveMode === "overlay";
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.currentTarget.querySelector("details[open]") || document.querySelector('[role="dialog"]')) return;
    event.preventDefault();
    event.stopPropagation();
    controller.closeRightPanel();
  };

  return (
    <>
      {isOverlay && <div className={styles.scrim} data-panel-scrim="true" data-panel-state={motion.state} aria-hidden="true" onClick={controller.closeRightPanel} />}
      <aside id="editor-right-panel" ref={asideRef} aria-label={RIGHT_PANEL_ARIA_LABELS[controller.activeTab]} onKeyDown={onKeyDown} onTransitionEnd={motion.onTransitionEnd}
        {...motion.panelAttrs} inert={inertBehindOverlay ? true : motion.panelAttrs.inert} className={`${styles.panel} ${isOverlay ? styles.overlay : ""}`}>
        <EditorRightPanelHeader activeTab={controller.activeTab} chaptersCount={ed.chapters.length} openCommentsCount={rev.openCommentsCount}
          needsRecheck={rev.needsRecheck} versionsCount={ver.versions.length} onSelectTab={controller.selectTab} onClose={controller.closeRightPanel} />
        <div id="editor-right-tabpanel" role="tabpanel" aria-labelledby={`editor-right-tab-${controller.activeTab}`} ref={bodyRef}
          onScroll={(e) => controller.rememberScroll(controller.activeTab, e.currentTarget.scrollTop)} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <EditorRightPanelBody controller={controller} ed={ed} rev={rev} ver={ver} bookId={bookId} chapterId={chapterId} />
        </div>
      </aside>
    </>
  );
}
