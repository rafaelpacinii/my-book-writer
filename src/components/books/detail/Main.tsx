import { PageContent } from "@/components/shared/PageContent";
import { BookDetailHeader } from "./BookDetailHeader";
import { ChaptersSectionHeader } from "./ChaptersSectionHeader";
import { ChaptersGrid } from "./ChaptersGrid";
import { PlotWorkspace } from "./PlotWorkspace";
import { ChapterModals } from "./ChapterModals";
import { DetailNotFound } from "./DetailNotFound";
import { DetailSkeleton } from "./DetailSkeleton";
import { useBookDetail } from "./useBookDetail";
import styles from "./book.module.css";

export function Main({ bookId }: { bookId: string }) {
  return <BookWorkspace key={bookId} bookId={bookId} />;
}

function BookWorkspace({ bookId }: { bookId: string }) {
  const d = useBookDetail(bookId);
  const { plot } = d;
  if (d.failed) return (
    <PageContent>
      <p role="alert">Não foi possível carregar o livro e seus capítulos.</p>
      <button onClick={d.retry} className="underline">Tentar novamente</button>
    </PageContent>
  );
  if (d.isLoading) return <DetailSkeleton />;
  if (!d.book) return <DetailNotFound />;

  const create = () => d.setIsModalOpen(true);
  return (
    <PageContent>
      <div className={styles.workspace} onFocusCapture={e => d.track(e.target)} onClickCapture={e => d.track(e.target)}>
        <BookDetailHeader book={d.book} formatName={d.formatName} fontName={d.fontName} />
        <ChaptersSectionHeader
          busy={d.moving || plot.isSaving}
          chaptersCount={d.chapters.length}
          viewMode={d.viewMode}
          onViewModeChange={d.changeView}
          onNewChapter={create}
        />
        <p role="status" className={d.moveError ? "mb-3 text-sm text-danger" : styles.notice}>{d.notice}</p>
        {d.viewMode === "board" ? (
          <PlotWorkspace bookId={bookId} chapters={d.chapters} plot={plot} />
        ) : (
          <div inert={d.moving}>
            <ChaptersGrid
              chapters={d.chapters} bookId={bookId} onNewChapter={create}
              onRename={d.setChapterToRename} onDelete={d.setChapterToDelete}
              onDropReorder={d.handleDropReorder}
            />
          </div>
        )}
        <ChapterModals
          isNewOpen={d.isModalOpen} onNewClose={() => d.setIsModalOpen(false)} onNewCreate={d.handleCreateChapter}
          chapterToRename={d.chapterToRename} onRenameClose={() => d.setChapterToRename(null)}
          onRenameConfirm={d.handleConfirmRename}
          chapterToDelete={d.chapterToDelete} onDeleteClose={() => d.setChapterToDelete(null)}
          onDeleteConfirm={d.handleConfirmDelete}
        />
      </div>
    </PageContent>
  );
}
