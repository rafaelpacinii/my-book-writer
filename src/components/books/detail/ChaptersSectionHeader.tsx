import { LayoutGrid, Columns3, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./book.module.css";

interface Props {
  busy: boolean;
  chaptersCount: number;
  viewMode: "grid" | "board";
  onViewModeChange: (mode: "grid" | "board") => void;
  onNewChapter: () => void;
}

const modes = [["grid", "Grade", LayoutGrid], ["board", "Quadro de Trama", Columns3]] as const;

export function NewChapterButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" data-new-chapter className={styles.create} onClick={onClick}>
      <Plus size={16} aria-hidden="true" /> Novo capítulo
    </Button>
  );
}

export function ChaptersSectionHeader({ busy, chaptersCount, viewMode, onViewModeChange, onNewChapter }: Props) {
  return (
    <div className={styles.toolbar} inert={busy}>
      <h2>{viewMode === "grid" ? "Capítulos" : "Trama"}</h2>
      {chaptersCount > 0 && (
        <>
          <span className="rounded-md bg-surface-hover px-2 py-0.5 text-xs font-semibold text-muted">
            {chaptersCount}
          </span>
          <div role="group" aria-label="Modo de visualização dos capítulos" className={styles.switcher}>
            {modes.map(([mode, label, Icon]) => (
              <button key={mode} type="button" data-motion="toggle" aria-pressed={viewMode === mode}
                onClick={() => onViewModeChange(mode)}>
                <Icon size={14} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <NewChapterButton onClick={onNewChapter} />
        </>
      )}
    </div>
  );
}
