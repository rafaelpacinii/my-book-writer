import { ArrowLeft, Maximize2, X } from "lucide-react";
import styles from "./codexPanel.module.css";

interface Props {
  title: string;
  showBack: boolean;
  onBack: () => void;
  onExpand?: () => void;
  onClose: () => void;
}

export function CodexPanelHeader({ title, showBack, onBack, onExpand, onClose }: Props) {
  return (
    <header className={styles.header}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {showBack && (
          <button type="button" data-codex-back onClick={onBack} aria-label="Voltar para a lista"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground">
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
        )}
        <h2 className={styles.heading}>{title}</h2>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {onExpand && (
          <button type="button" onClick={onExpand} aria-label="Expandir Códice" title="Expandir Códice"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground">
            <Maximize2 size={15} aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Fechar Códice" title="Fechar Códice"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
