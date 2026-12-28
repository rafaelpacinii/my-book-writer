import { CodexContent } from "@/components/codex/CodexContent";
import { useCodexWorkspace } from "@/hooks/useCodexWorkspace";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { CodexSkeleton } from "@/components/codex/CodexSkeleton";

export function Main() {
  const hub = useCodexWorkspace();
  return (
    <div id="codex-panel" role={hub.section === "entries" ? "tabpanel" : undefined}
      aria-labelledby={hub.section === "entries" ? `codex-tab-${hub.kind}` : undefined}>
      {hub.error && <ErrorState message={hub.error} onRetry={hub.retry} />}
      {(!hub.error || hub.entities.length > 0) && (
        <LoadingRegion isLoading={hub.isLoading && !hub.entities.length} label="Carregando Códice" skeleton={<CodexSkeleton />}>
          <CodexContent hub={hub} />
        </LoadingRegion>
      )}
    </div>
  );
}
