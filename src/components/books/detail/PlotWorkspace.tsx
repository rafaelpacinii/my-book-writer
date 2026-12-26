import type { useBookPlotBoard } from "@/hooks/useBookPlotBoard";
import type { ChapterSummary } from "@/types/chapter";
import { focusChapter } from "./useBookWorkspace";
import { ChapterPlotBoard } from "./ChapterPlotBoard";
import { ChapterPlotModal } from "./ChapterPlotModal";

interface Props {
  bookId: string;
  chapters: ChapterSummary[];
  plot: ReturnType<typeof useBookPlotBoard>;
}

export function PlotWorkspace({ bookId, chapters, plot }: Props) {
  const editing = chapters.find(c => c.id === plot.editingChapterId);
  const { isSaving } = plot;

  async function restoreAfterSave(id: string, request: Promise<boolean>, modal = false) {
    const success = await request;
    if (success || !modal) requestAnimationFrame(() => focusChapter(id, "select"));
  }

  function edit(id: string | null) {
    if (isSaving) return;
    plot.clearError();
    plot.setEditingChapterId(id);
  }

  return (
    <>
      {plot.loadFailed && (
        <p role="alert" className="mb-4 text-sm text-danger">
          Não foi possível atualizar a trama e os vínculos.{" "}
          <button className="underline" onClick={plot.retry}>Tentar novamente</button>
        </p>
      )}
      {!plot.ready && !plot.loadFailed && <p role="status">Carregando trama…</p>}
      {!editing && plot.saveError && <p role="alert" className="mb-3 text-danger">{plot.saveError}</p>}
      {plot.ready && (
        <fieldset disabled={isSaving || plot.loadFailed} className="min-w-0">
          <ChapterPlotBoard
            bookId={bookId}
            chapters={chapters}
            byChapter={plot.byChapter}
            entityMap={plot.entityMap}
            onEditPlot={edit}
            disabled={isSaving || plot.loadFailed}
            onDragStatus={plot.quickStatus}
            onStatusChange={(id, status) => void restoreAfterSave(id, plot.quickStatus(id, status))}
          />
        </fieldset>
      )}
      {editing && (
        <ChapterPlotModal
          key={editing.id}
          isOpen
          chapterTitle={editing.title}
          initial={plot.byChapter.get(editing.id)}
          entities={plot.entities}
          isSaving={isSaving}
          error={plot.saveError}
          onClose={() => edit(null)}
          onSave={(input) => void restoreAfterSave(editing.id, plot.savePlot(editing.id, input), true)}
        />
      )}
    </>
  );
}
