import { BookMarked, Clock, Compass, SlidersHorizontal } from "lucide-react";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexSectionNav({ hub }: { hub: CodexHub }) {
  const active = "bg-primary-soft text-primary font-semibold";
  const idle = "text-foreground/80 hover:bg-surface-hover hover:text-foreground";
  const base = "flex min-h-9 w-full shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav aria-label="Seções do Códice" className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-border bg-surface p-2 md:w-48 md:flex-col md:border-b-0 md:border-r md:p-3">
      <button type="button" data-motion="nav" aria-pressed={hub.section === "overview"}
        onClick={() => hub.chooseSection("overview")}
        className={`${base} ${hub.section === "overview" ? active : idle}`}>
        <Compass size={15} aria-hidden="true" className="shrink-0" />Visão geral
      </button>
      <button type="button" data-motion="nav" aria-pressed={hub.section === "entries"}
        onClick={() => hub.chooseSection("entries")}
        className={`${base} ${hub.section === "entries" ? active : idle}`}>
        <BookMarked size={15} aria-hidden="true" className="shrink-0" />Enciclopédia
      </button>
      <button type="button" data-motion="nav" aria-pressed={hub.section === "timeline"}
        onClick={() => hub.chooseSection("timeline")} disabled={!hub.scope}
        className={`${base} ${hub.section === "timeline" ? active : idle}`}>
        <Clock size={15} aria-hidden="true" className="shrink-0" />Linha do tempo
      </button>
      <button type="button" data-motion="nav" aria-pressed={hub.section === "templates"}
        onClick={() => hub.chooseSection("templates")}
        className={`${base} ${hub.section === "templates" ? active : idle}`}>
        <SlidersHorizontal size={15} aria-hidden="true" className="shrink-0" />Personalização
      </button>
    </nav>
  );
}
