import { LayoutAction } from "./LayoutAction";
import { MoreHorizontal } from "lucide-react";
import { useBookMenu } from "@/hooks/useBookMenu";
import { EditorSecondaryActions } from "./EditorSecondaryActions";
import type { EditorActionProps } from "./editorActionTypes";
import styles from "./editorChrome.module.css";

export function EditorHeaderActions(props: EditorActionProps) {
  const menuRef = useBookMenu();
  return (
    <>
      <div className={styles.expandedActions}>
        <EditorSecondaryActions {...props} />
      </div>
      <div className={styles.compactActions}>
        <LayoutAction onClick={props.onOpenSettings} />
        <details ref={menuRef} className="relative">
          <summary aria-label="Mais opções do editor"
            className={`${styles.action} list-none [&::-webkit-details-marker]:hidden`}>
            <MoreHorizontal size={16} /><span>Mais</span>
          </summary>
          <div className={`${styles.popup} rounded-lg border border-border bg-surface shadow-lg`}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest("button, a") && menuRef.current) {
                menuRef.current.open = false;
              }
            }}>
            <EditorSecondaryActions {...props} compact />
          </div>
        </details>
      </div>
    </>
  );
}
