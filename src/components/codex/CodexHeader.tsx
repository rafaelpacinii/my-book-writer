import { Archive, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CodexHub } from "@/hooks/useCodexHub";

const sectionMeta = {
  entries: { title: "Enciclopédia", fallback: "Personagens, lugares, organizações e conceitos do seu mundo." },
  overview: { title: "Visão geral", fallback: "Busca, fichas relacionadas e acontecimentos do contexto." },
  timeline: { title: "Linha do tempo", fallback: "Organize eventos históricos, eras e marcos cronológicos conectados às fichas do Códice." },
  templates: { title: "Personalização", fallback: "Escolha tipos e personalize modelos do seu mundo." },
} as const;

export function CodexHeader({ hub }: { hub: CodexHub }) {
  const meta = sectionMeta[hub.section];
  const currentType = hub.kind === "all" ? null : hub.types.find((t) => t.id === hub.kind || t.slug === hub.kind);
  const subtitle = hub.context
    ? `${hub.context.name}${currentType && hub.section === "entries" ? ` · ${currentType.plural_name}` : ""}`
    : meta.fallback;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-2xl leading-tight text-foreground">{meta.title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        {(hub.section === "entries" || hub.section === "overview") && (
          <Button type="button" onClick={() => hub.setCreating(true)} disabled={!hub.canCreate || hub.isLoading}>
            <Plus size={15} aria-hidden="true" />Nova ficha
          </Button>
        )}
      </div>
      {hub.context?.is_archived && (
        <p className="flex w-full items-center gap-2 rounded-lg bg-surface-hover px-3 py-2 text-xs text-muted">
          <Archive size={15} aria-hidden="true" />Códice arquivado. Suas fichas continuam disponíveis para consulta.
        </p>
      )}
    </div>
  );
}
