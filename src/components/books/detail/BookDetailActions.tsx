import { Link } from "react-router";
import { Settings, FileDown, BookMarked, Clock } from "lucide-react";
import styles from "./book.module.css";

const actions = [
  ["/codex/timeline", "Linha do tempo", Clock],
  ["/books/front-matter", "Páginas iniciais", BookMarked],
  ["/books/settings", "Configurações", Settings],
  ["/books/export", "Exportar", FileDown],
] as const;

export function BookDetailActions({ bookId }: { bookId: string }) {
  return (
    <div className={styles.actions}>
      {actions.map(([path, label, Icon]) => (
        <Link key={path} to={path + "?bookId=" + encodeURIComponent(bookId)}>
          <Icon size={16} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </div>
  );
}
