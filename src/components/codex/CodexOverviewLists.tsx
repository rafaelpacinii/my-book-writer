import { Link } from "react-router";
import { BookOpen, Clock, Eye, Star } from "lucide-react";
import { CodexOverviewEntityList } from "@/components/codex/CodexOverviewEntityList";
import { CodexOverviewPending } from "@/components/codex/CodexOverviewPending";
import { codexTimelineHref } from "@/utils/codexHub";
import type { Book } from "@/types/book";
import type { CodexEntity, CodexEntityType, CodexEntityView, CodexScopeInput } from "@/types/codex";
import type { TimelineEvent } from "@/types/worldbuilding";

interface Props {
  scope: CodexScopeInput; entities: CodexEntity[]; types: CodexEntityType[];
  books: Book[]; events: TimelineEvent[]; recentViews: CodexEntityView[];
  archived?: boolean; onExploreEntries: () => void;
}

export function CodexOverviewLists({ scope, entities, types, books, events, recentViews, archived = false, onExploreEntries }: Props) {
  const byId = new Map(entities.map((e) => [e.id, e]));
  const consulted = recentViews.map((v) => byId.get(v.entity_id)).filter((e): e is CodexEntity => Boolean(e)).slice(0, 6);
  const edited = [...entities].sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id)).slice(0, 6);
  const favorites = entities.filter((e) => e.is_favorite).slice(0, 6);
  const narrativeEvents = [...events].sort((a, b) => a.event_order - b.event_order || a.id.localeCompare(b.id)).slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <CodexOverviewEntityList title="Consultadas recentemente" icon={Eye} iconClassName="text-primary"
          emptyText="Nenhuma ficha consultada recentemente."
          emptyAction={<button type="button" data-motion="link" onClick={onExploreEntries} className="font-semibold text-primary hover:underline">Explorar Enciclopédia</button>}
          entities={consulted} types={types} scope={scope} />
        <CodexOverviewEntityList title="Editadas recentemente"
          emptyText="Ainda não há fichas editadas neste contexto." entities={edited} types={types} scope={scope} />
        <CodexOverviewEntityList title="Favoritas" icon={Star} iconClassName="text-warning"
          emptyText="Marque fichas com estrela para fixá-las aqui." entities={favorites} types={types} scope={scope} />
      </div>
      <CodexOverviewPending entities={entities} scope={scope} archived={archived} />
      <section className="border-t border-border pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-xl text-foreground">
            <Clock size={16} className="text-primary" aria-hidden="true" />Acontecimentos (ordem narrativa)
          </h2>
          <Link to={codexTimelineHref(scope)} data-motion="link" className="text-xs font-semibold text-primary">Abrir linha do tempo</Link>
        </div>
        {narrativeEvents.length === 0 ? <p className="text-xs text-muted">Nenhum acontecimento registrado neste contexto.</p> : (
          <ul className="grid gap-1.5 sm:grid-cols-2">{narrativeEvents.map((event) => (
            <li key={event.id} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs">
              <div className="font-semibold text-foreground">{event.title}</div>
              {event.era_label && <div className="text-muted">{event.era_label}</div>}
            </li>
          ))}</ul>
        )}
      </section>
      <section className="border-t border-border pt-4">
        <h2 className="mb-2.5 flex items-center gap-2 font-display text-lg text-foreground">
          <BookOpen size={15} className="text-primary" aria-hidden="true" />Obras vinculadas
        </h2>
        {books.length === 0 ? <p className="text-xs text-muted">Nenhum livro vinculado.</p> : (
          <div className="flex flex-wrap gap-2">{books.map((book) => (
            <Link key={book.id} to={`/books/view?bookId=${encodeURIComponent(book.id)}`}
              className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-surface-hover hover:text-primary">
              {book.title}
            </Link>
          ))}</div>
        )}
      </section>
    </div>
  );
}
