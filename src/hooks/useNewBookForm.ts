import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCatalog } from "@/hooks/useCatalog";
import { useNewBookCollections } from "@/hooks/useNewBookCollections";
import { useBooks } from "@/hooks/useBooks";
import { saveBookCoverImage } from "@/lib/api/images";
import { validateBookLayout } from "@/utils/bookMeasurements";

export function useNewBookForm() {
  const navigate = useNavigate();
  const { profile, isLoading: isProfileLoading, error: profileError, refreshProfile } = useProfile();
  const { formats, fonts, isLoading: isCatalogLoading, error: catalogError, refreshCatalog } = useCatalog();
  const { addBook, editBook } = useBooks(profile?.id);

  const collections = useNewBookCollections(profile?.id);

  const pendingBook = useRef<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const layoutRef = useRef<HTMLInputElement>(null);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [title, setTitleState] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [author, setAuthor] = useState("");
  const [formatId, setFormatIdState] = useState("");
  const [fontId, setFontId] = useState("");
  const [fontSize, setFontSizeState] = useState(11);
  const [lineHeight, setLineHeightState] = useState(1.4);
  const [marginMm, setMarginMmState] = useState(20);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setTitle = (val: string) => { setTitleState(val); if (titleError) setTitleError(null); };
  const setFormatId = (val: string) => { setFormatIdState(val); if (layoutError) setLayoutError(null); };
  const setFontSize = (val: number) => { setFontSizeState(val); if (layoutError) setLayoutError(null); };
  const setLineHeight = (val: number) => { setLineHeightState(val); if (layoutError) setLayoutError(null); };
  const setMarginMm = (val: number) => { setMarginMmState(val); if (layoutError) setLayoutError(null); };

  useEffect(() => {
    if (profile?.display_name && !author) {
      setAuthor(profile.display_name);
    }
  }, [profile, author]);

  useEffect(() => {
    if (formats.length > 0 && !formatId) setFormatIdState(formats[0].id);
    if (fonts.length > 0 && !fontId) setFontId(fonts[0].id);
  }, [formats, fonts, formatId, fontId]);

  const handleSubmit = async (e: React.FormEvent) => {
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
      [marginMm, marginMm, marginMm, marginMm],
    );
    setLayoutError(error);
    if (error) {
      setLayoutOpen(true);
      requestAnimationFrame(() => layoutRef.current?.focus());
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const marginUm = Math.round(marginMm * 1000);
      const input = {
        profile_id: profile?.id || "local-default-id",
        title: trimmedTitle,
        ...collections.collectionInput(),
        ...(pendingBook.current && !collections.seriesId ? { clear_series: true } : {}),
        ...(pendingBook.current && !collections.universeId ? { clear_universe: true } : {}),
        author_name: author.trim() || profile?.display_name || "Autor",
        format_id: formatId || formats[0]?.id || "fmt-br-14x21",
        font_preset_id: fontId || fonts[0]?.id || "font-merriweather",
        font_size_pt: fontSize,
        line_height_ratio: lineHeight,
        margin_top_um: marginUm,
        margin_bottom_um: marginUm,
        margin_left_um: marginUm,
        margin_right_um: marginUm,
      };
      const newBook = pendingBook.current
        ? await editBook(pendingBook.current, input) : await addBook(input);
      pendingBook.current = newBook.id;

      if (coverUrl && newBook?.id) {
        await saveBookCoverImage(newBook.id, coverUrl);
      }

      void navigate("/home");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível criar o livro.";
      setSubmitError(pendingBook.current ? `O livro foi criado, mas a capa não foi salva. Tente novamente. ${message}` : message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    loadError: profileError || catalogError || collections.collectionsError,
    hasData: Boolean(profile && formats.length && fonts.length && !collections.collectionsError),
    isLoading: isProfileLoading || isCatalogLoading || collections.isCollectionsLoading,
    retry: () => { void refreshProfile(); void refreshCatalog(); collections.refreshCollections(); },
    submitError, ...collections,
    titleRef, layoutRef, layoutOpen, setLayoutOpen,
    title, setTitle, titleError, layoutError,
    author, setAuthor,
    formatId, setFormatId, formats,
    fontId, setFontId, fonts,
    fontSize, setFontSize,
    lineHeight, setLineHeight,
    marginMm, setMarginMm,
    coverUrl, setCoverUrl,
    isSubmitting, handleSubmit,
    cancel: () => { void navigate("/library"); }, isCatalogLoading,
  };
}
