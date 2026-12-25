import { Minimize2 } from "lucide-react";
import { CodexAction } from "./EditorSecondaryActions";
import styles from "./editorChrome.module.css";

interface Props {
  title: string;
  onExitFocus: () => void;
  codexOpen: boolean;
  toggleCodex: () => void;
}

export function EditorFocusHeader({ title, onExitFocus, codexOpen, toggleCodex }: Props) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
      <span className="mr-auto truncate font-display text-lg" title={title}>{title || "Sem título"}</span>
      <CodexAction open={codexOpen} toggle={toggleCodex} />
      <button type="button" onClick={onExitFocus} className={styles.action}>
        <Minimize2 size={16} /> Sair do foco
      </button>
    </header>
  );
}
