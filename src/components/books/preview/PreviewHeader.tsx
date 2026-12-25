import type { ReactNode } from "react";

interface Props {
  bookTitle?: string;
  children: ReactNode;
}

export function PreviewHeader({ bookTitle, children }: Props) {
  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-4 border-b border-border bg-surface px-5 py-3 select-none">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {bookTitle && <span className="max-w-64 truncate text-sm font-bold text-foreground">{bookTitle}</span>}
        <span className="min-w-0 truncate text-xs text-muted">Livro completo · somente leitura</span>
      </div>
      {children}
    </header>
  );
}

