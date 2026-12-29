import { useEffect, useState } from "react";
import { listBooks } from "@/lib/api/books";
import { listRecentCodexViews } from "@/lib/api/codex";
import { listTimelineEvents } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import type { Book } from "@/types/book";
import type { CodexEntityView, CodexScopeInput } from "@/types/codex";
import type { TimelineEvent } from "@/types/worldbuilding";

export function useCodexOverviewData(scope: CodexScopeInput | null) {
  const [books, setBooks] = useState<Book[]>([]);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [recentViews, setRecentViews] = useState<CodexEntityView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const profileId = scope?.profile_id;
  const bookId = scope?.book_id ?? null;
  const seriesId = scope?.series_id ?? null;
  const universeId = scope?.universe_id ?? null;

  useEffect(() => subscribeDataChanges((change) => {
    if (["codex", "books", "series", "universes", "restore"].includes(change)) {
      setVersion((v) => v + 1);
    }
  }), []);

  useEffect(() => {
    if (!profileId || (!bookId && !universeId && !seriesId)) {
      setBooks([]);
      setEvents([]);
      setRecentViews([]);
      setError(null);
      return;
    }
    let active = true;
    const reqScope: CodexScopeInput = seriesId ? { profile_id: profileId, series_id: seriesId } : bookId
      ? { profile_id: profileId, book_id: bookId }
      : { profile_id: profileId, universe_id: universeId! };

    Promise.all([
      listBooks(profileId),
      listTimelineEvents(reqScope),
      listRecentCodexViews(reqScope, 6).catch(() => []),
    ])
      .then(([allBooks, timeline, views]) => {
        if (!active) return;
        const linked = universeId
          ? allBooks.filter((item) => item.universe_id === universeId)
          : seriesId ? allBooks.filter((item) => item.series_id === seriesId) : allBooks.filter((item) => item.id === bookId);
        setBooks(linked.sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
        setEvents(timeline.sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 5));
        setRecentViews(views);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError("Não foi possível carregar os dados relacionados ao mundo.");
      });
    return () => { active = false; };
  }, [profileId, bookId, seriesId, universeId, version]);

  return { books, events, recentViews, error };
}
