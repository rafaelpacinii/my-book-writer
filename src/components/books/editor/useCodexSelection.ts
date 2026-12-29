import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { captureSelectionOffsets, getTextLength } from "@/utils/editorSelectionAnchor";
import type { EditorReturnAnchor } from "@/lib/codex/handoff";

interface Bookmark {
  anchor: Node;
  start: number;
  focus: Node;
  end: number;
  revision: number;
}

function validPoint(root: HTMLElement, node: Node, offset: number) {
  return root.contains(node) && offset <= (node instanceof Text ? node.length : node.childNodes.length);
}

// Save direction and global offsets too. Looking up selected words is ambiguous in repeated paragraphs.
export function useCodexSelection(
  content: RefObject<HTMLDivElement | null>,
  chapterId: string,
  meta?: { profileId: string | null; bookId: string; contentRevision: number; viewMode: "continuous" | "paged" },
) {
  const bookmark = useRef<Bookmark | null>(null);
  const lastOffsets = useRef<{ start: number; end: number; direction: "forward" | "backward" | "none"; textLength: number } | null>(null);
  const metaRevision = meta?.contentRevision ?? 0;
  const revisionRef = useRef(metaRevision);

  useLayoutEffect(() => {
    revisionRef.current = metaRevision;
    if (bookmark.current && bookmark.current.revision !== metaRevision) {
      bookmark.current = null;
    }
  }, [metaRevision]);

  useLayoutEffect(() => {
    function snapshot(editor: HTMLElement) {
      const selection = document.getSelection();
      const anchor = selection?.anchorNode;
      const focus = selection?.focusNode;
      if (selection && anchor && focus && editor.contains(anchor) && editor.contains(focus)) {
        bookmark.current = {
          anchor,
          start: selection.anchorOffset,
          focus,
          end: selection.focusOffset,
          revision: revisionRef.current,
        };
        const offsets = captureSelectionOffsets(editor, selection);
        if (offsets) lastOffsets.current = { ...offsets, textLength: getTextLength(editor) };
      }
    }
    function remember(event: FocusEvent) {
      const editor = content.current;
      if (!editor || event.target !== editor) return;
      snapshot(editor);
    }
    function onSelectionChange() {
      const editor = content.current;
      if (!editor || document.activeElement !== editor) return;
      snapshot(editor);
    }

    document.addEventListener("blur", remember, true);
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      document.removeEventListener("blur", remember, true);
      document.removeEventListener("selectionchange", onSelectionChange);
      bookmark.current = null;
      lastOffsets.current = null;
    };
  }, [content, chapterId]);

  const restore = useCallback((): boolean => {
    const editor = content.current;
    const point = bookmark.current;
    bookmark.current = null;
    if (!editor || !point || point.revision !== revisionRef.current
      || !validPoint(editor, point.anchor, point.start)
      || !validPoint(editor, point.focus, point.end)) return false;
    editor.focus({ preventScroll: true });
    document.getSelection()?.setBaseAndExtent(point.anchor, point.start, point.focus, point.end);
    return true;
  }, [content]);

  const metaProfileId = meta?.profileId ?? null;
  const metaBookId = meta?.bookId ?? "";
  const metaViewMode = meta?.viewMode ?? "continuous";

  const captureAnchor = useCallback((): EditorReturnAnchor | null => {
    if (!metaProfileId) return null;
    const pane = document.querySelector<HTMLElement>('[aria-label="Área de escrita"]');
    const editor = content.current;
    const liveOffsets = editor ? captureSelectionOffsets(editor, document.getSelection()) : null;
    const textLength = editor ? getTextLength(editor) : (lastOffsets.current?.textLength ?? 0);
    const chosen = liveOffsets ?? lastOffsets.current;
    return {
      profileId: metaProfileId,
      bookId: metaBookId,
      chapterId,
      contentRevision: metaRevision,
      textLength,
      scrollTop: pane?.scrollTop ?? 0,
      viewMode: metaViewMode,
      selectionStart: chosen?.start ?? null,
      selectionEnd: chosen?.end ?? null,
      selectionDirection: chosen?.direction ?? "none",
    };
  }, [content, chapterId, metaProfileId, metaBookId, metaRevision, metaViewMode]);

  return { restore, captureAnchor };
}
