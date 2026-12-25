import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { RestoreVersionButton } from "./RestoreVersionButton";
import { Button } from "@/components/ui/Button";

interface Props {
  bookId: string;
  chapterId: string;
  chapterTitle: string;
  versionNumber?: number;
  onRestore: () => Promise<boolean>;
  isLoading: boolean;
  onRefresh: () => void;
}

export function VersionsHeader(props: Props) {
  const { bookId, chapterId, chapterTitle, versionNumber, onRestore } = props;
  const editorHref = `/books/editor?bookId=${encodeURIComponent(bookId)}&chapterId=${encodeURIComponent(chapterId)}`;

  return (
    <header className="z-20 flex min-h-[72px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 select-none">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Link to={editorHref} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted hover:bg-surface-hover hover:text-foreground">
          <ArrowLeft size={14} aria-hidden="true" />Voltar ao editor
        </Link>
        <span className="min-w-0 truncate text-xs text-muted">
          <strong className="font-semibold text-foreground">{chapterTitle || "Sem título"}</strong> · Histórico de Versões
          {versionNumber !== undefined ? ` · Versão #${versionNumber}` : ""}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={props.isLoading} onClick={props.onRefresh}>Atualizar comparação</Button>
        {versionNumber !== undefined && <RestoreVersionButton versionNumber={versionNumber} disabled={props.isLoading} onRestore={onRestore} />}
      </div>
    </header>
  );
}

