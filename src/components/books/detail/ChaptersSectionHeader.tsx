import { LayoutGrid, Columns3 } from "lucide-react";

interface Props {
  chaptersCount: number;
  estimatedPages?: number;
  viewMode?: "grid" | "board";
  onViewModeChange?: (mode: "grid" | "board") => void;
}

export function ChaptersSectionHeader({
  chaptersCount,
  estimatedPages = 0,
  viewMode = "grid",
  onViewModeChange,
}: Props) {
  const subtitle =
    chaptersCount === 0
      ? "Seu livro começa aqui"
      : `${chaptersCount} ${chaptersCount === 1 ? "capítulo" : "capítulos"}${
          estimatedPages > 0 ? ` · ${estimatedPages} páginas estimadas` : ""
        }`;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 select-none">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-foreground">Capítulos</h2>
        <p className="text-xs font-medium text-muted">{subtitle}</p>
      </div>
      {onViewModeChange && chaptersCount > 0 && (
        <div role="group" aria-label="Modo de visualização dos capítulos" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
          <button type="button" onClick={() => onViewModeChange("grid")} aria-pressed={viewMode === "grid"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${
              viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground"
            }`}>
            <LayoutGrid size={14} aria-hidden="true" />Grade
          </button>
          <button type="button" onClick={() => onViewModeChange("board")} aria-pressed={viewMode === "board"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ${
              viewMode === "board" ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground"
            }`}>
            <Columns3 size={14} aria-hidden="true" />Quadro de Trama
          </button>
        </div>
      )}
    </div>
  );
}
