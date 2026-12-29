import { Archive, BookOpen, Search, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { CodexEmpty } from "@/components/codex/CodexEmpty";
import { codexFilterClearLabel, formatCodexFilterSummary } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexCatalogGuidance({ hub }: { hub: CodexHub }) {
  if (hub.isLoading && hub.entities.length === 0) return null;
  if (!hub.context || !hub.scope) return (
    <CodexEmpty icon={BookOpen} title="Seu mundo começa com uma história"
      description="Crie um Universo na aba Visão geral ou um Livro na Biblioteca para organizar suas fichas.">
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => hub.chooseSection("overview")}>Abrir Visão geral</Button>
        <LinkButton variant="outline" to="/library">Ir para a Biblioteca</LinkButton>
      </div>
    </CodexEmpty>
  );
  if (hub.visible.length > 0) return null;

  const onlyFavorites = hub.favoritesOnly && !hub.search.trim()
    && hub.kind === "all" && !hub.statusFilter && !hub.tag;
  if (onlyFavorites) {
    return (
      <CodexEmpty icon={Star} title="Nenhuma ficha favorita"
        description="Marque fichas com a estrela para fixá-las aqui e encontrá-las rapidamente.">
        <Button variant="outline" onClick={hub.clearFilters}>Ver todas as fichas</Button>
      </CodexEmpty>
    );
  }

  const filterArgs = {
    query: hub.search, typeFilter: hub.kind, favoritesOnly: hub.favoritesOnly,
    statusFilter: hub.statusFilter, tag: hub.tag, types: hub.types,
  };
  const hasFilter = Boolean(hub.search.trim() || hub.favoritesOnly || hub.statusFilter || hub.tag || hub.kind !== "all");
  if (hasFilter && (hub.entities.length > 0 || hub.search.trim() || hub.favoritesOnly || hub.statusFilter || hub.tag)) {
    const label = formatCodexFilterSummary(filterArgs);
    return (
      <CodexEmpty icon={Search} title="Nenhuma ficha encontrada"
        description={label ? `Nenhum resultado para: ${label}.` : "Ajuste busca, tipo, favoritos ou status."}>
        <Button variant="outline" onClick={hub.clearFilters}>{codexFilterClearLabel(filterArgs)}</Button>
      </CodexEmpty>
    );
  }

  if (hub.context.is_archived) {
    return (
      <CodexEmpty icon={Archive} title="Códice arquivado"
        description="Este contexto não possui fichas e está em modo somente leitura." />
    );
  }

  const typeLabel = hub.kind === "all"
    ? "fichas"
    : (hub.types.find((t) => t.id === hub.kind || t.slug === hub.kind)?.plural_name ?? "fichas").toLocaleLowerCase("pt-BR");
  return (
    <CodexEmpty icon={Sparkles} title={`Ainda não há ${typeLabel}`}
      description="Use “Nova ficha” no cabeçalho para registrar o primeiro elemento deste mundo." />
  );
}
