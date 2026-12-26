import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { getBookById, updateBook } from "@/lib/api/books";
import { useCatalog } from "@/hooks/useCatalog";
import {
  createChapter,
  deleteChapter,
  getChapterById,
  listChapters,
  reorderChapters,
  saveChapterContent,
  updateChapterTitle,
} from "@/lib/api/chapters";
import {
  countCharacters,
  countWords,
  estimateReadingTime,
  parseChapterText,
  serializeChapterText,
} from "@/utils/chapterContent";
import { executeFormatAction, type FormatAction } from "@/utils/textFormatting";
import { useEditorPreferences } from "@/hooks/useEditorPreferences";
import { useEditorChapterSidebar } from "@/hooks/useEditorChapterSidebar";
import { matchesShortcut } from "@/utils/keyboardShortcuts";
import type { Book, UpdateBookInput } from "@/types/book";
import type { Chapter, ChapterSummary } from "@/types/chapter";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export function useChapterEditor(bookId: string, chapterId: string) {
  const navigate = useNavigate();
  const { formats, fonts } = useCatalog();
  const { preferences } = useEditorPreferences();
  const [book, setBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const contentRef = useRef<HTMLDivElement>(null);
  const originalTitleRef = useRef("");
  const originalTextRef = useRef("");
  const revisionRef = useRef(1);
  const loadedChapterRef = useRef<string | null>(null);
  const saveInFlightRef = useRef<Promise<boolean> | null>(null);
  const latestDraftRef = useRef({ chapterId, title, text });
  latestDraftRef.current = { chapterId, title, text };
  const [isOpeningExport, setIsOpeningExport] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [chapterToDelete, setChapterToDelete] = useState<ChapterSummary | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const { isDrawerOpen, setIsDrawerOpen } = useEditorChapterSidebar();
  const [isNewChapterModalOpen, setIsNewChapterModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"continuous" | "paged">("continuous");
  const [isFitMode, setIsFitMode] = useState(true);

  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);

  const updateActiveStyles = useCallback(() => {
    if (typeof document === "undefined") return;
    try {
      setIsBold(document.queryCommandState("bold"));
      setIsItalic(document.queryCommandState("italic"));
      setIsUnderline(document.queryCommandState("underline"));
    } catch {
      // Ignora erro se seleção estiver fora
    }
  }, []);

  const handleFormat = useCallback(
    (action: FormatAction) => {
      executeFormatAction(action);
      if (contentRef.current) {
        setText(contentRef.current.innerHTML);
      }
      updateActiveStyles();
    },
    [updateActiveStyles],
  );

  const handleUndo = useCallback(() => {
    if (typeof document !== "undefined") {
      document.execCommand("undo");
      if (contentRef.current) {
        setText(contentRef.current.innerHTML);
      }
      updateActiveStyles();
    }
  }, [updateActiveStyles]);

  const handleRedo = useCallback(() => {
    if (typeof document !== "undefined") {
      document.execCommand("redo");
      if (contentRef.current) {
        setText(contentRef.current.innerHTML);
      }
      updateActiveStyles();
    }
  }, [updateActiveStyles]);

  // Carrega dados iniciais do livro e do capítulo
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    loadedChapterRef.current = null;
    setChapter(null);

    Promise.all([
      getBookById(bookId),
      listChapters(bookId),
      getChapterById(chapterId),
    ])
      .then(([b, chaps, chap]) => {
        if (!active) return;
        setBook(b);
        setChapters(chaps);
        if (chap) {
          loadedChapterRef.current = chap.id;
          setChapter(chap);
          setTitle(chap.title);
          originalTitleRef.current = chap.title;
          const parsed = parseChapterText(chap.content_json);
          setText(parsed);
          originalTextRef.current = parsed;
          revisionRef.current = chap.content_revision;
          setSaveStatus("saved");
        }
      })
      .catch(() => {
        if (active) setChapter(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId, chapterId]);

  // Serialize saves and read the latest draft after an earlier save finishes.
  const saveNow = useCallback(async (): Promise<boolean> => {
    if (!chapterId || loadedChapterRef.current !== chapterId) return false;
    while (saveInFlightRef.current) await saveInFlightRef.current;

    const operation = (async () => {
      try {
        while (true) {
          const draft = latestDraftRef.current;
          if (draft.chapterId !== chapterId) return false;
          const currentTitle = draft.title.trim();
          if (!currentTitle) {
            setSaveStatus("error");
            return false;
          }
          const hasTitleChanged = currentTitle !== originalTitleRef.current;
          const hasTextChanged = draft.text !== originalTextRef.current;
          if (!hasTitleChanged && !hasTextChanged) {
            setSaveStatus("saved");
            return true;
          }
          setSaveStatus("saving");
          if (hasTitleChanged) {
            await updateChapterTitle(chapterId, currentTitle);
            originalTitleRef.current = currentTitle;
          }
          if (hasTextChanged) {
            const updated = await saveChapterContent(
              chapterId, revisionRef.current, serializeChapterText(draft.text),
            );
            revisionRef.current = updated.content_revision;
            originalTextRef.current = draft.text;
            if (latestDraftRef.current.chapterId === chapterId) setChapter(updated);
          }
          setLastSavedAt(new Date());
        }
      } catch {
        setSaveStatus("error");
        return false;
      }
    })();
    saveInFlightRef.current = operation;
    try {
      return await operation;
    } finally {
      if (saveInFlightRef.current === operation) saveInFlightRef.current = null;
    }
  }, [chapterId]);

  const handleExport = useCallback(async () => {
    setIsOpeningExport(true);
    try {
      if (await saveNow()) {
        void navigate(`/books/export?bookId=${encodeURIComponent(bookId)}`);
      }
    } finally {
      setIsOpeningExport(false);
    }
  }, [bookId, navigate, saveNow]);

  // Auto-save com debounce configurável
  useEffect(() => {
    const hasTitleChanged = title.trim() !== originalTitleRef.current;
    const hasTextChanged = text !== originalTextRef.current;

    if (!hasTitleChanged && !hasTextChanged) {
      return;
    }

    setSaveStatus("unsaved");
    if (!preferences.autosaveEnabled) return;

    const timer = setTimeout(() => {
      void saveNow();
    }, preferences.autosaveIntervalMs);

    return () => clearTimeout(timer);
  }, [title, text, saveNow, preferences.autosaveEnabled, preferences.autosaveIntervalMs]);

  // Atalho customizável para salvar capítulo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (matchesShortcut(e, preferences.shortcuts.save)) {
        e.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveNow, preferences.shortcuts.save]);

  // Métricas do texto em tempo real (extrai texto limpo do HTML)
  const wordCount = useMemo(() => countWords(text), [text]);
  const charCount = useMemo(() => countCharacters(text), [text]);
  const readingTime = useMemo(() => estimateReadingTime(wordCount), [wordCount]);

  // Capítulos anterior e próximo
  const { prevChapter, nextChapter, currentIndex } = useMemo(() => {
    const idx = chapters.findIndex((c) => c.id === chapterId);
    return {
      prevChapter: idx > 0 ? chapters[idx - 1] : null,
      nextChapter: idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null,
      currentIndex: idx >= 0 ? idx : 0,
    };
  }, [chapters, chapterId]);

  const handleSelectChapter = useCallback(
    async (targetChapterId: string) => {
      if (targetChapterId === chapterId) return;
      if (!await saveNow()) return;
      void navigate(`/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(targetChapterId)}`);
    },
    [chapterId, bookId, saveNow, navigate],
  );

  const handleQuickCreateChapter = useCallback(
    async (newTitle: string, newType?: string, customName?: string) => {
      if (!await saveNow()) throw new Error("Não foi possível salvar o capítulo atual. Tente novamente antes de criar outro.");
      const created = await createChapter({
        book_id: bookId,
        title: newTitle,
        chapter_type: newType as Chapter["chapter_type"],
        custom_type_name: customName,
      });
      setIsNewChapterModalOpen(false);
      setIsDrawerOpen(false);
      void navigate(`/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(created.id)}`);
    },
    [bookId, saveNow, navigate, setIsDrawerOpen],
  );

  const requestDeleteChapter = useCallback((chap: ChapterSummary) => {
    setChapterToDelete(chap);
    setIsDeleteModalOpen(true);
  }, []);

  const handleDeleteChapter = async () => {
    const targetId = chapterToDelete?.id || chapterId;
    if (!targetId) return;
    try {
      await deleteChapter(targetId);
      setIsDeleteModalOpen(false);
      if (targetId === chapterId) {
        void navigate(`/books/view?bookId=${encodeURIComponent(bookId)}`);
      } else {
        setChapters((prev) => prev.filter((c) => c.id !== targetId));
      }
    } catch {
      // erro tratado no hook
    } finally {
      setChapterToDelete(null);
    }
  };

  const handleReorderChapters = useCallback(
    async (sourceIndex: number, targetIndex: number) => {
      if (sourceIndex === targetIndex) return;
      const reordered = [...chapters];
      const [moved] = reordered.splice(sourceIndex, 1);
      reordered.splice(targetIndex, 0, moved);
      try {
        await reorderChapters(bookId, reordered.map((c) => c.id));
        setChapters(reordered.map((chapter, position) => ({ ...chapter, position })));
        return true;
      } catch {
        const refreshed = await listChapters(bookId).catch(() => null);
        if (refreshed) setChapters(refreshed);
        return false;
      }
    },
    [bookId, chapters],
  );

  const handleUpdateBook = useCallback(
    async (input: UpdateBookInput) => {
      try {
        const updated = await updateBook(bookId, input);
        setBook(updated);
        return true;
      } catch {
        return false;
      }
    },
    [bookId],
  );

  const handleUpdateFont = useCallback(
    (fontId: string) => {
      void handleUpdateBook({ font_preset_id: fontId });
    },
    [handleUpdateBook],
  );

  const handleUpdateFontSize = useCallback(
    (pt: number) => {
      void handleUpdateBook({ font_size_pt: pt });
    },
    [handleUpdateBook],
  );

  return {
    book,
    formats,
    fonts,
    bookFormat: formats.find((format) => format.id === book?.format_id),
    bookFont: fonts.find((font) => font.id === book?.font_preset_id),
    chapter,
    chapters,
    isLoading,
    title,
    setTitle,
    text,
    setText,
    contentRef,
    handleFormat,
    handleUndo,
    handleRedo,
    isBold,
    isItalic,
    isUnderline,
    updateActiveStyles,
    saveStatus,
    lastSavedAt,
    saveNow,
    handleExport,
    isOpeningExport,
    isFocusMode,
    setIsFocusMode,
    isDrawerOpen,
    setIsDrawerOpen,
    isNewChapterModalOpen,
    setIsNewChapterModalOpen,
    isSettingsModalOpen,
    setIsSettingsModalOpen,
    viewMode,
    setViewMode,
    isFitMode,
    setIsFitMode,
    handleSelectChapter,
    handleQuickCreateChapter,
    handleReorderChapters,
    handleUpdateBook,
    handleUpdateFont,
    handleUpdateFontSize,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    chapterToDelete,
    setChapterToDelete,
    requestDeleteChapter,
    handleDeleteChapter,
    wordCount,
    charCount,
    readingTime,
    prevChapter,
    nextChapter,
    currentIndex,
    preferences,
  };
}
