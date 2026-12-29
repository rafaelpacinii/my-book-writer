import { BookMarked, Clock, Compass, SlidersHorizontal } from "lucide-react";
import { CODEX_SECTION_LABELS } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";

const SECTIONS = [
  { id: "overview", icon: Compass, requiresScope: false },
  { id: "entries", icon: BookMarked, requiresScope: false },
  { id: "timeline", icon: Clock, requiresScope: true },
  { id: "templates", icon: SlidersHorizontal, requiresScope: false },
] as const;

export function CodexSectionNav({ hub }: { hub: CodexHub }) {
  const active = "bg-primary-soft text-primary font-semibold";
  const idle = "text-foreground/80 hover:bg-surface-hover hover:text-foreground";
  const base = "flex min-h-9 w-full shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav aria-label="Seções do Códice" className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-border bg-surface p-2 md:w-48 md:flex-col md:border-b-0 md:border-r md:p-3">
      {SECTIONS.map(({ id, icon: Icon, requiresScope }) => {
        const current = hub.section === id;
        return (
          <button key={id} type="button" data-motion="nav" aria-pressed={current}
            aria-current={current ? "page" : undefined}
            disabled={requiresScope && !hub.scope}
            onClick={() => hub.chooseSection(id)}
            className={`${base} ${current ? active : idle}`}>
            <Icon size={15} aria-hidden="true" className="shrink-0" />{CODEX_SECTION_LABELS[id]}
          </button>
        );
      })}
    </nav>
  );
}
