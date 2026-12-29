import { CodexCatalog } from "@/components/codex/CodexCatalog";
import { CodexCatalogGuidance } from "@/components/codex/CodexCatalogGuidance";
import { CodexOverview } from "@/components/codex/CodexOverview";
import { CodexTypesSection } from "@/components/codex/CodexTypesSection";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexContent({ hub }: { hub: CodexHub }) {
  if (hub.section === "overview") return <CodexOverview hub={hub} />;
  if (hub.section === "templates") return <CodexTypesSection hub={hub} />;
  return (
    <div className="flex flex-col gap-6">
      <CodexCatalog hub={hub} />
      <CodexCatalogGuidance hub={hub} />
    </div>
  );
}
