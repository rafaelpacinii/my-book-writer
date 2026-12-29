import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { useOverlayFocusTrap } from "@/hooks/useOverlayFocusTrap";
import { VersionDrawerHeader } from "./VersionDrawerHeader";
import { VersionDrawerBody } from "./VersionDrawerBody";
import { useHistoryAction } from "@/hooks/useHistoryAction";
import { DeleteVersionModal } from "@/components/books/versions/DeleteVersionModal";
import type { VersionDrawerProps } from "./types";
import styles from "@/components/books/editor/review/review.module.css";

export function VersionDrawer(props: VersionDrawerProps) {
  const { isOpen, overlay = false, instantExit = false, onClose, versions, onDeleteVersion, bookId, chapterId } = props;
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const motion = useSidePanelMotion({ isOpen, side: "right", mode: overlay ? "overlay" : "fixed", routeKey: pathname, instantExit });
  useOverlayFocusTrap(isOpen && motion.effectiveMode === "overlay", ref, {
    fallbackFocus: () => document.querySelector<HTMLElement>('#main-content')?.focus(),
  });
  const navigation = useHistoryAction(chapterId);
  const navigate = useNavigate();
  const [versionToDelete, setVersionToDelete] = useState<{ id: string; versionNumber: number } | null>(null);
  if (!motion.isMounted) return null;

  const handleSelect = (versionId: string) => {
    if (!bookId || !chapterId) return;
    void navigation.run(async () => {
      if (!await props.onBeforeNavigate()) throw new Error("Salve o rascunho antes de abrir a comparação.");
      void navigate(`/books/versions?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapterId)}&versionId=${encodeURIComponent(versionId)}`);
    });
  };
  const handleRequestDelete = (versionId: string) => {
    const target = versions.find((v) => v.id === versionId);
    setVersionToDelete({ id: versionId, versionNumber: target?.version_number ?? 0 });
  };
  const handleConfirmDelete = async () => {
    if (!versionToDelete) return;
    await onDeleteVersion(versionToDelete.id);
    setVersionToDelete(null);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (versionToDelete || document.querySelector('[role="dialog"]')) return;
    event.preventDefault();
    onClose();
  };
  const isOverlay = motion.effectiveMode === "overlay";
  return (
    <>
      {isOverlay && <div className={styles.scrim} data-panel-scrim="true" data-panel-state={motion.state} aria-hidden="true" onClick={onClose} />}
      <aside ref={ref} aria-label="Histórico de versões" onKeyDown={handleKeyDown} onTransitionEnd={motion.onTransitionEnd}
        {...motion.panelAttrs} className={`${styles.drawer} ${isOverlay ? styles.overlay : ""}`}>
        <VersionDrawerHeader count={versions.length} onClose={onClose} bookId={bookId} chapterId={chapterId} />
        <VersionDrawerBody {...props} error={navigation.error || props.error} onSelect={handleSelect} onDelete={handleRequestDelete} />
        <DeleteVersionModal isOpen={Boolean(versionToDelete)} onClose={() => setVersionToDelete(null)}
          onConfirm={handleConfirmDelete} versionNumber={versionToDelete?.versionNumber} />
      </aside>
    </>
  );
}
