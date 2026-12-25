import { SlidersHorizontal } from "lucide-react";
import styles from "./editorChrome.module.css";

export function LayoutAction({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Diagramação"
      title="Diagramação do livro" className={styles.action}>
      <SlidersHorizontal size={16} /><span>Diagramação</span>
    </button>
  );
}
