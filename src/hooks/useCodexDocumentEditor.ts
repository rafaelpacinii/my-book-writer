import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useEditorPreferences } from "@/hooks/useEditorPreferences";
import { resolveCodexScope } from "@/lib/api/codex";
import {
  createCodexDocumentVersion,
  deleteCodexDocumentVersion,
  getCodexDocumentVersion,
  getOrCreateCodexDocument,
  listCodexDocumentVersions,
  restoreCodexDocumentVersion,
  saveCodexDocument,
  setCodexDocumentTrackChanges,
} from "@/lib/api/codexDocuments";
import {
  countWords,
  estimateReadingTime,
  extractPlainText,
  parseChapterText,
  serializeChapterText,
} from "@/utils/chapterContent";
import { computeWordDiff } from "@/utils/textDiff";
import { executeFormatAction, type FormatAction } from "@/utils/textFormatting";
import { matchesShortcut } from "@/utils/keyboardShortcuts";
import type { CodexScopeInput } from "@/types/codex";
import type {
  CodexDocument,
  CodexDocumentVersion,
  CodexDocumentVersionSummary,
} from "@/types/codexDocument";
import type { SaveStatus } from "@/components/books/editor/useChapterEditor";

export function useCodexDocumentEditor(params: {
  bookId: string | null;
  seriesId: string | null;
  universeId: string | null;
  entityId: string;
  fieldId: string;
}) {
  const { profile, isLoading: profileLoading } = useProfile();
  const { preferences } = useEditorPreferences();
  const [scope, setScope] = useState<CodexScopeInput | null>(null);
  const [archived, setArchived] = useState(false);
  const [doc, setDoc] = useState<CodexDocument | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [html, setHtml] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [versions, setVersions] = useState<CodexDocumentVersionSummary[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<CodexDocumentVersion | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [busyVersion, setBusyVersion] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const contentRef = useRef<HTMLDivElement>(null);
  const savedTitleRef = useRef("");
  const savedHtmlRef = useRef("");
  const revisionRef = useRef(1);
  const latestRef = useRef({ title, html, docId: "" });
  latestRef.current = { title, html, docId: doc?.id ?? "" };

  const requestedScope: CodexScopeInput | null = useMemo(() => {
    if (!profile || !params.entityId || !params.fieldId) return null;
    if ([params.bookId, params.seriesId, params.universeId].filter(x => x !== null).length !== 1) return null;
    if (params.seriesId) return { profile_id: profile.id, series_id: params.seriesId };
    if (params.bookId) return { profile_id: profile.id, book_id: params.bookId };
    if (params.universeId) return { profile_id: profile.id, universe_id: params.universeId };
    return null;
  }, [profile, params.bookId, params.seriesId, params.universeId, params.entityId, params.fieldId]);

  useEffect(() => {
    if (profileLoading) return;
    if (!requestedScope) {
      setError("Informe a ficha, o documento e exatamente um Livro ou Universo.");
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const resolved = await resolveCodexScope(requestedScope);
        const eff = requestedScope;
        const loaded = await getOrCreateCodexDocument(eff, params.entityId, params.fieldId);
        const list = await listCodexDocumentVersions(eff, loaded.id);
        if (!active) return;
        const parsed = parseChapterText(loaded.content_json);
        setScope(eff);
        setArchived(resolved.is_archived);
        setDoc(loaded);
        setTitle(loaded.title);
        setHtml(parsed);
        savedTitleRef.current = loaded.title;
        savedHtmlRef.current = parsed;
        revisionRef.current = loaded.content_revision;
        setVersions(list);
        setSelectedVersion(null);
        setSaveStatus("saved");
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Não foi possível abrir o documento narrativo.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [profileLoading, requestedScope, params.entityId, params.fieldId, attempt]);

  const refreshVersions = useCallback(async (targetScope: CodexScopeInput, docId: string) => {
    const list = await listCodexDocumentVersions(targetScope, docId);
    setVersions(list);
  }, []);

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (!scope || !doc || archived) return true;
    const draft = latestRef.current;
    const trimmed = draft.title.trim();
    if (!trimmed) {
      setSaveStatus("error");
      return false;
    }
    if (trimmed === savedTitleRef.current && draft.html === savedHtmlRef.current) {
      setSaveStatus("saved");
      return true;
    }
    setSaveStatus("saving");
    try {
      const updated = await saveCodexDocument(scope, doc.id, {
        expected_revision: revisionRef.current,
        title: trimmed,
        content_json: serializeChapterText(draft.html),
      });
      revisionRef.current = updated.content_revision;
      savedTitleRef.current = updated.title;
      savedHtmlRef.current = draft.html;
      setDoc(updated);
      setSaveStatus("saved");
      await refreshVersions(scope, updated.id);
      return true;
    } catch (err) {
      setSaveStatus("error");
      setHistoryError(err instanceof Error ? err.message : "Não foi possível salvar o documento.");
      return false;
    }
  }, [scope, doc, archived, refreshVersions]);

  useEffect(() => {
    if (!doc || archived) return;
    if (title.trim() === savedTitleRef.current && html === savedHtmlRef.current) return;
    setSaveStatus("unsaved");
    if (!preferences.autosaveEnabled) return;
    const timer = setTimeout(() => { void saveNow(); }, preferences.autosaveIntervalMs);
    return () => clearTimeout(timer);
  }, [doc, archived, title, html, preferences.autosaveEnabled, preferences.autosaveIntervalMs, saveNow]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (matchesShortcut(event, preferences.shortcuts.save)) {
        event.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preferences.shortcuts.save, saveNow]);

  const updateActiveStyles = useCallback(() => {
    if (typeof document === "undefined") return;
    try {
      setIsBold(document.queryCommandState("bold"));
      setIsItalic(document.queryCommandState("italic"));
      setIsUnderline(document.queryCommandState("underline"));
    } catch { /* selection outside editor */ }
  }, []);

  const handleFormat = useCallback((action: FormatAction) => {
    if (archived) return;
    executeFormatAction(action);
    if (contentRef.current) setHtml(contentRef.current.innerHTML);
    updateActiveStyles();
  }, [archived, updateActiveStyles]);

  const handleUndo = useCallback(() => {
    if (archived) return;
    document.execCommand("undo");
    if (contentRef.current) setHtml(contentRef.current.innerHTML);
    updateActiveStyles();
  }, [archived, updateActiveStyles]);

  const handleRedo = useCallback(() => {
    if (archived) return;
    document.execCommand("redo");
    if (contentRef.current) setHtml(contentRef.current.innerHTML);
    updateActiveStyles();
  }, [archived, updateActiveStyles]);

  const createSnapshot = useCallback(async (description: string) => {
    if (!scope || !doc || archived) return;
    setBusyVersion(true);
    setHistoryError(null);
    try {
      if (!await saveNow()) return;
      await createCodexDocumentVersion(scope, doc.id, description || undefined);
      await refreshVersions(scope, doc.id);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Não foi possível salvar snapshot.");
    } finally { setBusyVersion(false); }
  }, [scope, doc, archived, saveNow, refreshVersions]);

  const selectVersion = useCallback(async (versionId: string) => {
    if (!scope) return;
    setHistoryError(null);
    try {
      const loaded = await getCodexDocumentVersion(scope, versionId);
      setSelectedVersion(loaded);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Não foi possível carregar versão.");
    }
  }, [scope]);

  const restoreVersion = useCallback(async (versionId: string) => {
    if (!scope || !doc || archived) return;
    setBusyVersion(true);
    setHistoryError(null);
    try {
      if (!await saveNow()) return;
      const updated = await restoreCodexDocumentVersion(scope, doc.id, versionId, revisionRef.current);
      const parsed = parseChapterText(updated.content_json);
      revisionRef.current = updated.content_revision;
      savedTitleRef.current = updated.title;
      savedHtmlRef.current = parsed;
      setDoc(updated);
      setTitle(updated.title);
      setHtml(parsed);
      if (contentRef.current) contentRef.current.innerHTML = parsed;
      setSelectedVersion(null);
      setSaveStatus("saved");
      await refreshVersions(scope, updated.id);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Não foi possível restaurar versão.");
    } finally { setBusyVersion(false); }
  }, [scope, doc, archived, saveNow, refreshVersions]);

  const deleteVersion = useCallback(async (versionId: string) => {
    if (!scope || !doc || archived) return;
    setBusyVersion(true);
    setHistoryError(null);
    try {
      await deleteCodexDocumentVersion(scope, versionId);
      if (selectedVersion?.id === versionId) setSelectedVersion(null);
      await refreshVersions(scope, doc.id);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Não foi possível excluir versão.");
    } finally { setBusyVersion(false); }
  }, [scope, doc, archived, selectedVersion, refreshVersions]);

  const toggleTrackChanges = useCallback(async () => {
    if (!scope || !doc || archived) return;
    setBusyVersion(true);
    setHistoryError(null);
    try {
      const updated = await setCodexDocumentTrackChanges(scope, doc.id, !doc.track_changes_enabled);
      setDoc(updated);
      await refreshVersions(scope, updated.id);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Não foi possível atualizar rastreamento.");
    } finally { setBusyVersion(false); }
  }, [scope, doc, archived, refreshVersions]);

  const wordCount = useMemo(() => countWords(html), [html]);
  const readingTime = useMemo(() => estimateReadingTime(wordCount), [wordCount]);
  const diffParts = useMemo(() => {
    if (!selectedVersion) return [];
    const oldText = extractPlainText(parseChapterText(selectedVersion.content_json));
    const currentText = extractPlainText(html);
    return computeWordDiff(oldText, currentText);
  }, [selectedVersion, html]);

  return {
    scope, archived, doc, isLoading, error, retry: () => setAttempt((n) => n + 1),
    title, setTitle, html, setHtml, contentRef, saveStatus, saveNow,
    wordCount, readingTime, autosaveEnabled: preferences.autosaveEnabled,
    isBold, isItalic, isUnderline, updateActiveStyles, handleFormat, handleUndo, handleRedo,
    versions, selectedVersion, setSelectedVersion, historyOpen, setHistoryOpen,
    historyError, busyVersion, createSnapshot, selectVersion, restoreVersion, deleteVersion,
    toggleTrackChanges, diffParts,
  };
}

export type CodexDocumentEditorState = ReturnType<typeof useCodexDocumentEditor>;
