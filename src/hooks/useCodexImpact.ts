import { useState } from "react";
import { listCodexContexts, listCodexEntities, resolveCodexScope } from "@/lib/api/codex";
import { listTimelineEvents } from "@/lib/api/worldbuilding";
import type { CodexScopeInput } from "@/types/codex";

async function counts(scope: CodexScopeInput) {
  const [entities, events] = await Promise.all([listCodexEntities(scope), listTimelineEvents(scope)]);
  if (!entities.length && !events.length) return null;
  return `${entities.length} ${entities.length === 1 ? "ficha" : "fichas"} e ${events.length} ${events.length === 1 ? "evento" : "eventos"}`;
}

export function useCodexImpact() {
  const [pending, setPending] = useState<{ message: string; finish: (ok: boolean) => void } | null>(null);
  async function confirm(source: CodexScopeInput, title: string, seriesId?: string | null, universeId?: string | null) {
    const profile_id = source.profile_id;
    const target = universeId ? { profile_id, universe_id: universeId } : seriesId ? { profile_id, series_id: seriesId } : null;
    const from = await resolveCodexScope(source);
    const to = target && await resolveCodexScope(target);
    const local = source.book_id ? from.book_id === source.book_id : from.series_id === source.series_id;
    if (!to && local) return true;
    if (to && (to.universe_id ? from.universe_id === to.universe_id : from.series_id === to.series_id)) return true;
    const [a, b] = await Promise.all([counts(source), target && counts(target)]);
    if (!a && !b) return true;
    const contexts = await listCodexContexts(profile_id);
    function name(owner: typeof from) {
      return contexts.find(c => c.id === (owner.universe_id ?? owner.series_id ?? owner.book_id)
        && c.kind === (owner.universe_id ? "universe" : owner.series_id ? "series" : "book"))?.name ?? title;
    }
    const dest = to ? name(to) : title;
    const message = local
      ? `O Códice de “${title}” (${a ?? "vazio"}) será reunido ao de “${dest}” (${b ?? "vazio"}). Fichas com nomes iguais continuarão separadas. Se retirar a obra depois, o material ficará em “${dest}”.`
      : `O material compartilhado de “${name(from)}” (${a ?? "vazio"}) ficará lá. “${title}” passará a usar o Códice de “${dest}” (${b ?? "vazio"}).`;
    return new Promise<boolean>(resolve => setPending({ message, finish(ok) { setPending(null); resolve(ok); } }));
  }
  return { pending, confirm };
}
