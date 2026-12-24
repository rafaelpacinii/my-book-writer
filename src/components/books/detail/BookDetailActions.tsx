import React from "react";
import { Link } from "react-router";
import { Settings, FileDown, BookMarked, Clock } from "lucide-react";

interface Props {
  bookId: string;
}

export function BookDetailActions({ bookId }: Props) {
  const btn = "inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-border bg-surface text-foreground font-bold text-xs hover:border-primary/40 transition-colors shadow-xs cursor-pointer";

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <Link to={`/codex/timeline?bookId=${encodeURIComponent(bookId)}`} className={btn} title="Linha do tempo do livro ou universo">
        <Clock className="w-4 h-4 text-muted" />
        <span>Linha do tempo</span>
      </Link>
      <Link to={`/books/front-matter?bookId=${encodeURIComponent(bookId)}`} className={btn} title="Personalizar páginas pré-textuais">
        <BookMarked className="w-4 h-4 text-muted" />
        <span>Páginas iniciais</span>
      </Link>
      <Link to={`/books/settings?bookId=${encodeURIComponent(bookId)}`} className={btn}>
        <Settings className="w-4 h-4 text-muted" />
        <span>Configurações</span>
      </Link>
      <Link to={`/books/export?bookId=${encodeURIComponent(bookId)}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary text-primary-foreground font-bold text-xs hover:opacity-90 transition-opacity shadow-xs">
        <FileDown className="w-4 h-4" />
        <span>Exportar</span>
      </Link>
    </div>
  );
}

