import { Link } from "react-router";
import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import { useQuickPeekCodex } from "@/hooks/useQuickPeekCodex";
import { QuickPeekSheetDetail } from "./QuickPeekSheetDetail";
import { QuickPeekEntityList } from "./QuickPeekEntityList";
import styles from "./editorChrome.module.css";

interface Props {
  bookId: string;
  chapterId: string;
  profileId?: string;
  onClose: () => void;
}

export function EditorQuickPeekPanel({ bookId, chapterId, profileId, onClose }: Props) {
  const qp = useQuickPeekCodex(bookId, chapterId, profileId);
  const panel = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    panel.current?.querySelector<HTMLElement>(qp.sheet ? "[data-back]" : "input")?.focus();
  }, [qp.sheet]);

  function escape(event: React.KeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    if (qp.selectedId) qp.setSelectedId(null);
    else if (qp.query) qp.setQuery("");
    else onClose();
  }

  return (
    <aside ref={panel} aria-label="Consulta rápida do Códice" onKeyDown={escape}
      className={styles.peek}>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className={styles.panelHeading}>Códice · Consulta rápida</h2>
        <button type="button" onClick={onClose} aria-label="Fechar consulta do Códice"
          className="rounded p-2 text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <Link className="px-4 pt-2 text-xs font-semibold text-primary hover:underline"
        to={"/codex?bookId=" + encodeURIComponent(bookId) + "&view=overview"}>Abrir Códice completo</Link>
      {qp.error && (
        <p role="alert" className="px-4 py-2 text-sm text-danger">
          {qp.error}{" "}
          <button className="underline" onClick={qp.retry}>Tentar novamente</button>
        </p>
      )}
      {qp.sheet && qp.scope ? (
        <QuickPeekSheetDetail sheet={qp.sheet} scope={qp.scope} isLinked={qp.isLinked}
          busy={qp.busy} linkError={qp.linkError}
          onBack={() => qp.setSelectedId(null)} onToggleLink={qp.toggleLinkToChapter} />
      ) : (
        <QuickPeekEntityList kind={qp.kind} onKindChange={qp.setKind} query={qp.query}
          onQueryChange={qp.setQuery} visible={qp.visible} isLoading={qp.isLoading}
          error={qp.error} onSelect={qp.setSelectedId} />
      )}
    </aside>
  );
}
