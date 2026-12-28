import { useCodexImpact } from "@/hooks/useCodexImpact";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { getBookById } from "@/lib/api/books";
import { loadBookCoverUrl, saveBookCoverImage } from "@/lib/api/images";
import { useSeries } from "@/hooks/useSeries";
import { useUniverses } from "@/hooks/useUniverses";
import { useBooks } from "@/hooks/useBooks";
import { useCatalog } from "@/hooks/useCatalog";
import type { Book } from "@/types/book";
import { validateBookLayout } from "@/utils/bookMeasurements";
import { useUnsavedNavigation } from "@/hooks/useUnsavedNavigation";

export function useBookSettings(bookId: string) {
  const navigate = useNavigate();
  const titleRef = useRef<HTMLInputElement>(null);
  const layoutRef = useRef<HTMLInputElement>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [isLoadingBook, setIsLoadingBook] = useState(true);

  const { formats, fonts, isLoading: isCatalogLoading } = useCatalog();
  const { editBook, removeBook } = useBooks(book?.profile_id);

  const seriesData = useSeries(book?.profile_id);
  const universeData = useUniverses(book?.profile_id);
  const [seriesId, setSeriesId] = useState("");
  const [chosenUniverse, setUniverseId] = useState("");
  const [title, setTitleState] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [author, setAuthor] = useState("");
  const [formatId, setFormatIdState] = useState("");
  const [fontId, setFontId] = useState("");
  const [fontSize, setFontSizeState] = useState(11);
  const [lineHeight, setLineHeightState] = useState(1.4);
  const [marginTopMm, setMarginTopMmState] = useState(20);
  const [marginBottomMm, setMarginBottomMmState] = useState(20);
  const [marginLeftMm, setMarginLeftMmState] = useState(20);
  const [marginRightMm, setMarginRightMmState] = useState(20);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [originalCoverUrl, setOriginalCoverUrl] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const setTitle = (val: string) => { setTitleState(val); if (titleError) setTitleError(null); };
  const setFormatId = (val: string) => { setFormatIdState(val); if (layoutError) setLayoutError(null); };
  const setFontSize = (val: number) => { setFontSizeState(val); if (layoutError) setLayoutError(null); };
  const setLineHeight = (val: number) => { setLineHeightState(val); if (layoutError) setLayoutError(null); };
  const setMarginTopMm = (val: number) => { setMarginTopMmState(val); if (layoutError) setLayoutError(null); };
  const setMarginBottomMm = (val: number) => { setMarginBottomMmState(val); if (layoutError) setLayoutError(null); };
  const setMarginLeftMm = (val: number) => { setMarginLeftMmState(val); if (layoutError) setLayoutError(null); };
  const setMarginRightMm = (val: number) => { setMarginRightMmState(val); if (layoutError) setLayoutError(null); };

  const inheritedUniverse = seriesData.series.find((item) => item.id === seriesId)?.universe_id;
  const universeId = inheritedUniverse || chosenUniverse;
  const isUniverseInherited = Boolean(inheritedUniverse);

  useEffect(() => {
    let isMounted = true;
    void getBookById(bookId).then((b) => {
      if (!isMounted) return;
      if (b) {
        setBook(b);
        setTitleState(b.title);
        setSeriesId(b.series_id ?? "");
        setUniverseId(b.universe_id ?? "");
        setAuthor(b.author_name);
        setFormatIdState(b.format_id);
        setFontId(b.font_preset_id);
        setFontSizeState(b.font_size_pt);
        setLineHeightState(b.line_height_ratio);
        setMarginTopMmState(b.margin_top_um / 1000);
        setMarginBottomMmState(b.margin_bottom_um / 1000);
        setMarginLeftMmState(b.margin_left_um / 1000);
        setMarginRightMmState(b.margin_right_um / 1000);

        void loadBookCoverUrl(bookId, b.card_image_asset_id).then((url) => {
          if (isMounted) {
            setCoverUrl(url);
            setOriginalCoverUrl(url);
          }
        }).catch((error: unknown) => {
          if (isMounted) setLayoutError(error instanceof Error ? error.message : "Não foi possível carregar a capa.");
        });
      }
      setIsLoadingBook(false);
    });
    return () => {
      isMounted = false;
    };
  }, [bookId]);

  const isDirty = useMemo(() => {
    if (!book) return false;
    return (
      coverUrl !== originalCoverUrl ||
      title !== book.title ||
      seriesId !== (book.series_id ?? "") ||
      universeId !== (book.universe_id ?? "") ||
      author !== book.author_name ||
      formatId !== book.format_id ||
      fontId !== book.font_preset_id ||
      fontSize !== book.font_size_pt ||
      lineHeight !== book.line_height_ratio ||
      marginTopMm !== book.margin_top_um / 1000 ||
      marginBottomMm !== book.margin_bottom_um / 1000 ||
      marginLeftMm !== book.margin_left_um / 1000 ||
      marginRightMm !== book.margin_right_um / 1000
    );
  }, [
    book, coverUrl, originalCoverUrl, title, author, seriesId, universeId, formatId, fontId, fontSize, lineHeight,
    marginTopMm, marginBottomMm, marginLeftMm, marginRightMm,
  ]);
  const navigation = useUnsavedNavigation(isDirty, `/books/view?bookId=${encodeURIComponent(bookId)}`);

  const impact = useCodexImpact();
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("O título do livro é obrigatório.");
      titleRef.current?.focus();
      return;
    }
    setTitleError(null);
    const error = validateBookLayout(
      formats.find((format) => format.id === formatId), fontSize, lineHeight,
      [marginTopMm, marginRightMm, marginBottomMm, marginLeftMm],
    );
    setLayoutError(error);
    if (error) {
      layoutRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    try {
      if (book && (seriesId !== (book.series_id ?? "") || universeId !== (book.universe_id ?? ""))
        && !await impact.confirm({ profile_id: book.profile_id, book_id: bookId }, book.title, seriesId, universeId)) return;
      let currentAssetId = book?.card_image_asset_id ?? null;
      if (coverUrl !== originalCoverUrl) {
        if (!coverUrl) {
          await saveBookCoverImage(bookId, null);
          currentAssetId = null;
        } else {
          const newAssetId = await saveBookCoverImage(bookId, coverUrl);
          if (newAssetId) {
            currentAssetId = newAssetId;
          }
        }
      }

      const universePatch = !isUniverseInherited && universeId !== (book?.universe_id ?? "")
        ? universeId ? { universe_id: universeId } : { clear_universe: true }
        : {};
      await editBook(bookId, {
        title: trimmedTitle,
        ...(seriesId !== (book?.series_id ?? "")
          ? seriesId ? { series_id: seriesId } : { clear_series: true }
          : {}),
        ...universePatch,
        author_name: author.trim() || "Autor",
        format_id: formatId,
        font_preset_id: fontId,
        card_image_asset_id: currentAssetId,
        font_size_pt: fontSize,
        line_height_ratio: lineHeight,
        margin_top_um: Math.round(marginTopMm * 1000),
        margin_bottom_um: Math.round(marginBottomMm * 1000),
        margin_left_um: Math.round(marginLeftMm * 1000),
        margin_right_um: Math.round(marginRightMm * 1000),
      });
      void navigate(`/books/view?bookId=${encodeURIComponent(bookId)}`);
    } catch (error) {
      setLayoutError(error instanceof Error ? error.message : "Não foi possível salvar as alterações. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await removeBook(bookId);
      setIsDeleteModalOpen(false);
      void navigate("/library");
    } catch (failure: unknown) {
      setDeleteError(
        failure instanceof Error && failure.message
          ? failure.message
          : "Não foi possível excluir este livro. Tente novamente.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    book, impact,
    isLoading: isLoadingBook || isCatalogLoading,
    titleRef, layoutRef,
    title, setTitle, titleError, layoutError, deleteError,
    seriesData, seriesId, setSeriesId,
    universeData, universeId, setUniverseId, isUniverseInherited,
    author, setAuthor,
    formatId, setFormatId, formats,
    fontId, setFontId, fonts,
    fontSize, setFontSize,
    lineHeight, setLineHeight,
    marginTopMm, setMarginTopMm,
    marginBottomMm, setMarginBottomMm,
    marginLeftMm, setMarginLeftMm,
    marginRightMm, setMarginRightMm,
    coverUrl, setCoverUrl,
    isDirty,
    isSubmitting,
    isDeleting,
    isDeleteModalOpen, setIsDeleteModalOpen: (open: boolean) => { if (!open) setDeleteError(null); setIsDeleteModalOpen(open); },
    isDiscardModalOpen: navigation.isOpen,
    closeDiscardModal: navigation.close,
    handleSave,
    handleConfirmDelete,
    handleCancel: navigation.cancel,
    handleConfirmDiscard: navigation.confirm,
  };
}
