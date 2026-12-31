import { useState } from "react";
import { useNavigate } from "react-router";
import { Orbit, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CodexEmpty } from "@/components/codex/CodexEmpty";
import { CodexOverviewLists } from "@/components/codex/CodexOverviewLists";
import { CodexCreateUniverseDialog } from "@/components/codex/CodexCreateUniverseDialog";
import { useCodexOverviewData } from "@/hooks/useCodexOverviewData";
import { codexHref, contextScope } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexOverview({ hub }: { hub: CodexHub }) {
  const navigate = useNavigate();
  const [universeOpen, setUniverseOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const overview = useCodexOverviewData(hub.profileId && hub.context ? contextScope(hub.profileId, hub.context) : null);

  function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    hub.setSearch(quickQuery.trim());
    hub.chooseSection("entries");
  }

  return (
    <div className="flex flex-col gap-5">
      {!hub.scope || !hub.context ? (
        <CodexEmpty icon={Orbit} title="Comece por um universo"
          description="Um universo pode reunir fichas, cronologia e vários livros no mesmo lugar.">
          {hub.profileId && <Button onClick={() => setUniverseOpen(true)}>Criar universo</Button>}
        </CodexEmpty>
      ) : (
        <>
          <form onSubmit={handleSearch} className="relative flex max-w-xl items-center">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 text-muted" />
            <input type="search" value={quickQuery} onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Buscar em todo o Códice..." aria-label="Buscar na visão geral do Códice"
              className="h-10 w-full rounded-lg border border-control-border bg-surface pl-9 pr-24 text-sm text-foreground" />
            <button type="submit"
              className="absolute right-1.5 inline-flex h-7 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground">
              Buscar
            </button>
          </form>
          {overview.error && <p role="alert" className="text-xs text-danger">{overview.error}</p>}
          <CodexOverviewLists scope={hub.scope} entities={hub.entities} types={hub.types}
            books={overview.books} events={overview.events} recentViews={overview.recentViews}
            archived={Boolean(hub.context.is_archived)}
            onExploreEntries={() => hub.chooseSection("entries")} />
        </>
      )}

      {universeOpen && hub.profileId && (
        <CodexCreateUniverseDialog profileId={hub.profileId} onClose={() => setUniverseOpen(false)}
          onCreated={(id) => {
            setUniverseOpen(false);
            navigate(codexHref({ id, kind: "universe" }, "all", "overview"));
          }} />
      )}
    </div>
  );
}
