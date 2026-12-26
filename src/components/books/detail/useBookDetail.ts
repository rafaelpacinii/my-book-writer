import { useBookPlotBoard } from "@/hooks/useBookPlotBoard";
import { useBookWorkspace, focusChapter } from "./useBookWorkspace";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { getBookById } from "@/lib/api/books";
import { useCatalog } from "@/hooks/useCatalog";
import { useChapters } from "@/hooks/useChapters";
import type { Book } from "@/types/book";
import type { ChapterSummary } from "@/types/chapter";

export function useBookDetail(bookId: string) {
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [isBookLoading, setIsBookLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [chapterToRename, setChapterToRename] = useState<ChapterSummary | null>(null);
  const [chapterToDelete, setChapterToDelete] = useState<ChapterSummary | null>(null);

  const [bookFailed, setBookFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState(false);
  const { formats, fonts } = useCatalog();
  const {
    chapters,
    isLoading: isChaptersLoading,
    loadFailed, refreshChapters,
    addChapter,
    renameChapter,
    changeChapterType,
    reorderChaptersList,
    removeChapter,
  } = useChapters(bookId);

  const plot = useBookPlotBoard(bookId, book?.profile_id);
  const isLoading = isBookLoading || isChaptersLoading;
  const workspace = useBookWorkspace(bookId, chapters, !isLoading && !!book && !loadFailed, plot.ready);
  useEffect(() => {
    if (!notice || moveError || moving) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice, moveError, moving]);

  const retry = () => {
    setBookFailed(false);
    setIsBookLoading(true);
    setAttempt(value => value + 1);
    void refreshChapters();
  };

  useEffect(() => {
    let isMounted = true;
    void getBookById(bookId)
      .then((b) => {
        if (isMounted) setBook(b);
      })
      .catch(() => { if (isMounted) setBookFailed(true); })
      .finally(() => {
        if (isMounted) setIsBookLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [bookId, attempt]);

  const formatName = formats.find((f) => f.id === book?.format_id)?.name;
  const fontName = fonts.find((f) => f.id === book?.font_preset_id)?.name;

  const handleCreateChapter = async (
    title: string,
    type?: ChapterSummary["chapter_type"],
    customName?: string
  ) => {
    const chapter = await addChapter(title, type, customName);
    workspace.remember(chapter.id, chapters.length);
    void navigate(
      `/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapter.id)}`
    );
  };

  const handleDropReorder = async (sourceIndex: number, targetIndex: number, restoreLink = true) => {
    if (sourceIndex === targetIndex || sourceIndex < 0 || targetIndex < 0) return;
    if (sourceIndex >= chapters.length || targetIndex >= chapters.length) return;

    const reordered = [...chapters];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const newOrderIds = reordered.map((c) => c.id);
    if (moving) return;
    setMoving(true);
    setNotice("Salvando ordem…");
    setMoveError(false);
    try {
      await reorderChaptersList(newOrderIds);
      workspace.remember(moved.id, targetIndex);
      setNotice(moved.title + " movido para a posição " + (targetIndex + 1) + ".");
      return true;
    } catch {
      setMoveError(true);
      setNotice("Não foi possível salvar a ordem. Confira os capítulos e tente novamente.");
      return false;
    } finally {
      setMoving(false);
      if (restoreLink) requestAnimationFrame(() => focusChapter(moved.id));
    }
  };

  const handleConfirmRename = async (
    newTitle: string,
    type: ChapterSummary["chapter_type"],
    customName?: string
  ) => {
    if (!chapterToRename) return;
    if (chapterToRename.title !== newTitle) {
      await renameChapter(chapterToRename.id, newTitle);
    }
    if (
      chapterToRename.chapter_type !== type ||
      (chapterToRename.custom_type_name ?? undefined) !== customName
    ) {
      await changeChapterType(chapterToRename.id, type, customName);
    }
    setChapterToRename(null);
  };

  const handleConfirmDelete = async () => {
    if (!chapterToDelete) return;
    const index = chapters.findIndex(c => c.id === chapterToDelete.id);
    const neighbor = chapters[index + 1] ?? chapters[index - 1];
    await removeChapter(chapterToDelete.id);
    requestAnimationFrame(() => focusChapter(neighbor?.id));
    setChapterToDelete(null);
  };

  return {
    book,
    formatName,
    fontName,
    chapters,
    ...workspace, plot, isLoading, retry, failed: bookFailed || loadFailed,
    moving, moveError, notice,
    isModalOpen,
    setIsModalOpen,
    chapterToRename,
    setChapterToRename,
    chapterToDelete,
    setChapterToDelete,
    handleCreateChapter,
    handleDropReorder,
    handleConfirmRename,
    handleConfirmDelete,
  };
}
