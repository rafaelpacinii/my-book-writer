import { useLayoutEffect, useRef, type RefObject } from "react";

interface Bookmark {
  anchor: Node;
  start: number;
  focus: Node;
  end: number;
}

function validPoint(root: HTMLElement, node: Node, offset: number) {
  return root.contains(node) && offset <= (node instanceof Text ? node.length : node.childNodes.length);
}

// Save the direction too. Looking up the selected words is ambiguous in repeated paragraphs.
export function useCodexSelection(content: RefObject<HTMLDivElement | null>, chapterId: string) {
  const bookmark = useRef<Bookmark | null>(null);

  useLayoutEffect(() => {
    function remember(event: FocusEvent) {
      const editor = content.current;
      if (!editor || event.target !== editor) return;
      const selection = document.getSelection();
      const anchor = selection?.anchorNode;
      const focus = selection?.focusNode;
      bookmark.current = selection && anchor && focus && editor.contains(anchor) && editor.contains(focus)
        ? { anchor, start: selection.anchorOffset, focus, end: selection.focusOffset }
        : null;
    }

    document.addEventListener("blur", remember, true);
    return () => {
      document.removeEventListener("blur", remember, true);
      bookmark.current = null;
    };
  }, [content, chapterId]);

  return function restore() {
    const editor = content.current;
    const point = bookmark.current;
    bookmark.current = null;
    if (!editor || !point || !validPoint(editor, point.anchor, point.start)
      || !validPoint(editor, point.focus, point.end)) return;
    editor.focus({ preventScroll: true });
    document.getSelection()?.setBaseAndExtent(point.anchor, point.start, point.focus, point.end);
  };
}
