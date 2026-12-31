import { useState } from "react";
import { useBooks } from "@/hooks/useBooks";
import { normalizeCodexSearch } from "@/utils/codexHub";
import { parseTimelineEntityIds } from "@/utils/worldbuildingDisplay";
import type { useUniverseTimeline } from "@/hooks/useUniverseTimeline";
import { TimelineEventCard } from "./TimelineEventCard";

export function TimelineList({ tl }: { tl: ReturnType<typeof useUniverseTimeline> }) {
  const [search, query] = useState("");
  const [era, setEra] = useState("");
  const [work, setWork] = useState("");
  const [person, setPerson] = useState("");
  const [selected, select] = useState("");
  const { books } = useBooks(tl.scope?.profile_id);
  const titles = new Map(books.map(b => [b.id, b.title]));
  const events = tl.events.filter(e => (!era || (e.era_label || "Sem era") === era)
    && (!work || (e.origin_book_id ?? e.book_id) === work)
    && (!person || parseTimelineEntityIds(e.entity_ids_json).includes(person))
    && normalizeCodexSearch([e.title, e.description, e.era_label].join(" ")).includes(normalizeCodexSearch(search.trim())));
  const active = events.find(e => e.id === selected) ?? events[0];
  const filtered = Boolean(search.trim() || era || work || person);
  const style = "min-h-9 min-w-[9.5rem] max-w-full flex-1 rounded-md border border-border bg-surface px-3 text-sm";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <input className={style} type="search" aria-label="Buscar acontecimentos" placeholder="Buscar…"
          value={search} onChange={e => query(e.target.value)} />
        <select className={style} aria-label="Era" value={era} onChange={e => setEra(e.target.value)}>
          <option value="">Todas as eras</option>
          {[...new Set(tl.events.map(e => e.era_label || "Sem era"))].map(v => <option key={v}>{v}</option>)}
        </select>
        <select className={style} aria-label="Obra" value={work} onChange={e => setWork(e.target.value)}>
          <option value="">Todas as obras</option>
          {books.filter(b => tl.events.some(e => (e.origin_book_id ?? e.book_id) === b.id))
            .map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
        <select className={style} aria-label="Personagem" value={person} onChange={e => setPerson(e.target.value)}>
          <option value="">Todos os personagens</option>
          {tl.entities.filter(e => e.kind === "character").map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {filtered && (
          <button type="button" data-motion="link" onClick={() => { query(""); setEra(""); setWork(""); setPerson(""); }}
            className="min-h-9 shrink-0 rounded-md px-2.5 text-xs font-semibold text-primary hover:bg-surface-hover">Limpar filtros</button>
        )}
      </div>
      <p role="status" className="text-xs text-muted tabular-nums">{events.length} {events.length === 1 ? "acontecimento" : "acontecimentos"}</p>
      {!active ? <p role="status">Nenhum acontecimento encontrado.</p> : (
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ol aria-label="Eventos cronológicos">
            {events.map((event, i) => (
              <li key={event.id}>
                {(!i || event.era_label !== events[i - 1].era_label) && (
                  <h2 className="mb-2 mt-4 break-words font-display text-xl">{event.era_label || "Sem era"}</h2>
                )}
                <button type="button" onClick={() => select(event.id)} aria-pressed={event.id === active.id}
                  className="flex w-full items-center justify-between gap-4 border-b border-border px-2 py-3 text-left text-sm hover:bg-surface-hover aria-pressed:bg-primary-soft">
                  <span className="min-w-0 break-words">{event.title}</span>
                  <span className="truncate text-xs text-muted">{titles.get(event.origin_book_id ?? event.book_id ?? "")}</span>
                </button>
              </li>
            ))}
          </ol>
          <TimelineEventCard tl={tl} event={active} filtered={filtered} />
        </div>
      )}
    </div>
  );
}
