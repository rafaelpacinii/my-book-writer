import { Plus } from "lucide-react";
import styles from "./codexPanel.module.css";

interface Props {
  archived: boolean;
  onCreate: () => void;
  onExpand: () => void;
}

export function CodexPanelFooter({ archived, onCreate, onExpand }: Props) {
  return (
    <footer className={styles.footer}>
      {!archived ? (
        <button type="button" onClick={onCreate}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">
          <Plus size={14} aria-hidden="true" />Nova ficha
        </button>
      ) : <span className="text-[11px] text-muted">Somente leitura</span>}
      <button type="button" onClick={onExpand}
        className="text-xs font-medium text-primary hover:underline">Abrir coleção</button>
    </footer>
  );
}
