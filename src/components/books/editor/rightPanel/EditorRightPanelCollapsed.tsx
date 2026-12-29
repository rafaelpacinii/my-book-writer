import { BookText, History, MessageSquare, PanelRightOpen } from "lucide-react";
import type { EditorRightTab } from "../useEditorRightPanelState";
import { REOPEN_TITLES } from "./useRightPanelHeader";
import styles from "./editorRightPanel.module.css";

interface Props {
  lastTab: EditorRightTab;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  onReopen: () => void;
  onOpenTab: (tab: EditorRightTab) => void;
}

export function EditorRightPanelCollapsed({ lastTab, buttonRef, onReopen, onOpenTab }: Props) {
  return (
    <aside aria-label="Painel direito recolhido" className={styles.collapsedRail}>
      <button ref={buttonRef} type="button" data-motion="expand" onClick={onReopen}
        aria-label={REOPEN_TITLES[lastTab]} aria-expanded={false} title={REOPEN_TITLES[lastTab]}
        className={styles.railButton}>
        <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
      </button>
      <div className="h-px w-6 bg-border" aria-hidden="true" />
      <button type="button" data-motion="icon" onClick={() => onOpenTab("chapters")}
        aria-label="Abrir aba Capítulos" title="Capítulos"
        className={`${styles.railButton} ${lastTab === "chapters" ? styles.railButtonActive : ""}`}>
        <BookText className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" data-motion="icon" onClick={() => onOpenTab("review")}
        aria-label="Abrir aba Revisão" title="Revisão"
        className={`${styles.railButton} ${lastTab === "review" ? styles.railButtonActive : ""}`}>
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" data-motion="icon" onClick={() => onOpenTab("versions")}
        aria-label="Abrir aba Histórico" title="Histórico"
        className={`${styles.railButton} ${lastTab === "versions" ? styles.railButtonActive : ""}`}>
        <History className="h-4 w-4" aria-hidden="true" />
      </button>
    </aside>
  );
}
