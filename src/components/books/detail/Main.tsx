import { PageContent } from "@/components/shared/PageContent";
import { BookDetailHeader } from "./BookDetailHeader";
import { ChaptersSectionHeader } from "./ChaptersSectionHeader";
import { ChaptersGrid } from "./ChaptersGrid";
import { ChapterPlotBoard } from "./ChapterPlotBoard";
import { ChapterPlotModal } from "./ChapterPlotModal";
import { ChapterModals } from "./ChapterModals";
import { DetailSkeleton } from "./DetailSkeleton";
import { DetailNotFound } from "./DetailNotFound";
import { useBookDetail } from "./useBookDetail";
import { useBookPlotBoard } from "@/hooks/useBookPlotBoard";

export function Main({ bookId }: { bookId: string }) {
  const d = useBookDetail(bookId);
  const plot = useBookPlotBoard(bookId, d.book?.profile_id);

  if (d.isLoading && !d.book) return <DetailSkeleton />;
  if (!d.book) return <DetailNotFound />;

  const editingChapter = d.chapters.find((c) => c.id === plot.editingChapterId) ?? null;

  return (
    <PageContent>
      <div className="pb-16">
        <BookDetailHeader book={d.book} formatName={d.formatName} fontName={d.fontName} />
        <ChaptersSectionHeader
          chaptersCount={d.chapters.length}
          viewMode={plot.viewMode}
          onViewModeChange={plot.setViewMode}
        />
        {plot.viewMode === "board" ? (
          <ChapterPlotBoard
            bookId={bookId}
            chapters={d.chapters}
            byChapter={plot.byChapter}
            entityMap={plot.entityMap}
            onEditPlot={plot.setEditingChapterId}
            onStatusChange={(id, status) => void plot.quickStatus(id, status)}
          />
        ) : (
          <ChaptersGrid
            chapters={d.chapters} bookId={bookId} onNewChapter={() => d.setIsModalOpen(true)}
            onRename={d.setChapterToRename} onDelete={d.setChapterToDelete}
            onMoveUp={(idx) => d.handleMoveChapter(idx, "up")}
            onMoveDown={(idx) => d.handleMoveChapter(idx, "down")}
            onDropReorder={d.handleDropReorder}
          />
        )}
        <ChapterModals
          isNewOpen={d.isModalOpen} onNewClose={() => d.setIsModalOpen(false)} onNewCreate={d.handleCreateChapter}
          chapterToRename={d.chapterToRename} onRenameClose={() => d.setChapterToRename(null)} onRenameConfirm={d.handleConfirmRename}
          chapterToDelete={d.chapterToDelete} onDeleteClose={() => d.setChapterToDelete(null)} onDeleteConfirm={d.handleConfirmDelete}
        />
        {editingChapter && (
          <ChapterPlotModal
            key={editingChapter.id}
            isOpen
            chapterTitle={editingChapter.title}
            initial={plot.byChapter.get(editingChapter.id)}
            entities={plot.entities}
            isSaving={plot.isSaving}
            onClose={() => plot.setEditingChapterId(null)}
            onSave={(input) => void plot.savePlot(editingChapter.id, input)}
          />
        )}
      </div>
    </PageContent>
  );
}
