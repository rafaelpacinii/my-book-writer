import { useCallback, useEffect, useState } from "react";
import {
  createChapter,
  deleteChapter,
  listChapters,
  reorderChapters,
  updateChapterTitle,
  updateChapterType,
} from "@/lib/api/chapters";
import type { Chapter, ChapterSummary } from "@/types/chapter";

export interface UseChaptersReturn {
  chapters: ChapterSummary[];
  isLoading: boolean;
  error: string | null;
  loadFailed: boolean;
  refreshChapters: () => Promise<void>;
  addChapter: (title: string, chapterType?: ChapterSummary["chapter_type"], customTypeName?: string | null) => Promise<Chapter>;
  renameChapter: (id: string, newTitle: string) => Promise<Chapter>;
  changeChapterType: (id: string, chapterType: ChapterSummary["chapter_type"], customTypeName?: string | null) => Promise<Chapter>;
  reorderChaptersList: (newOrderIds: string[]) => Promise<void>;
  removeChapter: (id: string) => Promise<void>;
}

export function useChapters(bookId?: string | null): UseChaptersReturn {
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(bookId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshChapters = useCallback(async () => {
    if (!bookId) {
      setChapters([]);
      setIsLoading(false);
      return;
    }
    setLoadFailed(false);
    setIsLoading(true);
    setError(null);
    try {
      const data = await listChapters(bookId);
      setChapters(data);
    } catch (err) {
      setLoadFailed(true);
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [bookId]);

  const addChapter = useCallback(
    async (
      title: string,
      chapterType: ChapterSummary["chapter_type"] = "standard",
      customTypeName?: string | null
    ): Promise<Chapter> => {
      if (!bookId) throw new Error("ID do livro não fornecido");
      setError(null);
      try {
        const newChapter = await createChapter({
          book_id: bookId,
          title: title.trim(),
          chapter_type: chapterType,
          custom_type_name: customTypeName,
        });
        const summary: ChapterSummary = {
          id: newChapter.id,
          book_id: newChapter.book_id,
          title: newChapter.title,
          position: newChapter.position,
          chapter_type: newChapter.chapter_type,
          custom_type_name: newChapter.custom_type_name,
          content_revision: newChapter.content_revision,
          track_changes_enabled: newChapter.track_changes_enabled,
          created_at: newChapter.created_at,
          updated_at: newChapter.updated_at,
        };
        setChapters((prev) => [...prev, summary]);
        return newChapter;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      }
    },
    [bookId]
  );

  const renameChapter = useCallback(
    async (id: string, newTitle: string): Promise<Chapter> => {
      setError(null);
      try {
        const updated = await updateChapterTitle(id, newTitle.trim());
        setChapters((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, title: updated.title, updated_at: updated.updated_at } : c
          )
        );
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      }
    },
    []
  );

  const changeChapterType = useCallback(
    async (
      id: string,
      chapterType: ChapterSummary["chapter_type"],
      customTypeName?: string | null
    ): Promise<Chapter> => {
      setError(null);
      try {
        const updated = await updateChapterType(id, chapterType, customTypeName);
        setChapters((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  chapter_type: updated.chapter_type,
                  custom_type_name: updated.custom_type_name,
                  updated_at: updated.updated_at,
                }
              : c
          )
        );
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        throw err;
      }
    },
    []
  );

  const reorderChaptersList = useCallback(
    async (newOrderIds: string[]): Promise<void> => {
      if (!bookId) return;
      setError(null);
      try {
        await reorderChapters(bookId, newOrderIds);
        setChapters((prev) => {
          const byId = new Map(prev.map(chapter => [chapter.id, chapter]));
          return newOrderIds.flatMap((id, position) => {
            const chapter = byId.get(id);
            return chapter ? [{ ...chapter, position }] : [];
          });
        });
      } catch (err) {
        // Keep the collection mounted so a failed write can return focus to its trigger.
        const confirmed = await listChapters(bookId).catch(() => null);
        if (confirmed) setChapters(confirmed);
        throw err;
      }
    },
    [bookId]
  );

  const removeChapter = useCallback(async (id: string): Promise<void> => {
    setError(null);
    try {
      await deleteChapter(id);
      setChapters((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      throw err;
    }
  }, []);

  useEffect(() => {
    void refreshChapters();
  }, [refreshChapters]);

  return {
    chapters,
    isLoading,
    error, loadFailed,
    refreshChapters,
    addChapter,
    renameChapter,
    changeChapterType,
    reorderChaptersList,
    removeChapter,
  };
}
