import { Search } from "lucide-react";
import { CodexContextSwitcher } from "@/components/codex/CodexContextSwitcher";
import { CodexTypeTabs } from "@/components/codex/CodexTypeTabs";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexFilters({ hub }: { hub: CodexHub }) {
  return (
    <div className="flex flex-col gap-2.5">
      <CodexContextSwitcher hub={hub} compact />
      <label className="library-search w-full">
        <Search aria-hidden="true" size={16} />
        <input type="search" aria-label="Buscar fichas" placeholder="Buscar fichas…"
          value={hub.search} onChange={(event) => hub.setSearch(event.target.value)} />
      </label>
      <CodexTypeTabs hub={hub} compact />
    </div>
  );
}
