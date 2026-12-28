import { BookOpen, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { CodexEmpty } from "@/components/codex/CodexEmpty";
import { CodexCatalog } from "@/components/codex/CodexCatalog";
import { CodexOverview } from "@/components/codex/CodexOverview";
import { CodexTypesSection } from "@/components/codex/CodexTypesSection";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexContent({ hub }: { hub: CodexHub }) {
  if (hub.section === "overview") return <CodexOverview hub={hub} />;
  if (hub.section === "templates") return <CodexTypesSection hub={hub} />;
  return <div className="flex flex-col gap-6"><CodexCatalog hub={hub} /><CatalogGuidance hub={hub} /></div>;
}

function CatalogGuidance({ hub }: { hub: CodexHub }) {
  const scope = hub.scope;
  const filtered = Boolean(hub.search.trim() || hub.favoritesOnly || hub.statusFilter || hub.tag);
  if (!hub.context || !scope) return (
    <CodexEmpty icon={BookOpen} title="Seu mundo começa com uma história"
      description="Crie um Universo na aba Visão geral ou um Livro na Biblioteca para organizar suas fichas.">
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => hub.chooseSection("overview")}>Abrir Visão geral</Button>
        <LinkButton variant="outline" to="/library">Ir para a Biblioteca</LinkButton>
      </div>
    </CodexEmpty>
  );
  if (hub.visible.length === 0) {
    const typeLabel = hub.kind === "all"
      ? "fichas"
      : (hub.types.find((t) => t.id === hub.kind || t.slug === hub.kind)?.plural_name ?? "fichas").toLocaleLowerCase("pt-BR");
    return (
      <CodexEmpty icon={filtered ? Search : Sparkles}
        title={filtered ? "Nenhuma ficha encontrada" : `Ainda não há ${typeLabel}`}
        description={filtered ? "Tente ajustar busca, favoritos ou status." : "Dê forma às suas ideias com um modelo de ficha pronto para começar."}>
        {filtered && <Button variant="outline" onClick={hub.clearFilters}>Mostrar todas as fichas</Button>}
      </CodexEmpty>
    );
  }
  return null;
}
