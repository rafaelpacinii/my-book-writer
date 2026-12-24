import { useEffect } from "react";
import { Archive } from "lucide-react";
import type { CodexDocumentEditorState } from "@/hooks/useCodexDocumentEditor";

export function CodexEditorCanvas({ ed }: { ed: CodexDocumentEditorState }) {
  const { contentRef, doc, html } = ed;
  useEffect(() => {
    const el = contentRef.current;
    if (el && el.innerHTML !== html) {
      el.innerHTML = html;
    }
  }, [doc?.id, contentRef, html]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {ed.archived && (
          <p className="flex items-center gap-2 rounded-lg bg-surface-hover p-3 text-xs text-muted">
            <Archive size={15} aria-hidden="true" />
            Códice arquivado. Este documento está disponível apenas para leitura.
          </p>
        )}
        <input
          type="text"
          aria-label="Título do documento narrativo"
          value={ed.title}
          disabled={ed.archived}
          maxLength={160}
          onChange={(e) => ed.setTitle(e.target.value)}
          placeholder="Título do documento..."
          className="w-full border-b border-border bg-transparent pb-2 font-display text-3xl font-bold text-foreground focus:border-primary focus:outline-none disabled:opacity-70"
        />
        <div
          ref={ed.contentRef}
          role="textbox"
          aria-multiline="true"
          aria-label="Conteúdo do documento narrativo"
          contentEditable={!ed.archived}
          suppressContentEditableWarning
          onInput={(e) => ed.setHtml(e.currentTarget.innerHTML)}
          onKeyUp={ed.updateActiveStyles}
          onMouseUp={ed.updateActiveStyles}
          className="editor-content min-h-[420px] rounded-xl border border-border bg-surface p-6 font-serif text-base leading-relaxed text-foreground focus:border-primary focus:outline-none"
        />
      </div>
    </div>
  );
}
