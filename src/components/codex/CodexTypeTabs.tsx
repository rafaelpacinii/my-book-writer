import { Layers } from "lucide-react";
import { CodexTypeIcon } from "@/components/codex/CodexTypeIcon";
import { useCodexTabs } from "@/hooks/useCodexTabs";
import { matchesEntityTypeFilter } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexTypeTabs({ hub, compact = false }: { hub: CodexHub; compact?: boolean }) {
  const tabsNavigation = useCodexTabs(hub.chooseKind);
  const activeCount = (typeKey: string) =>
    hub.entities.filter((item) => matchesEntityTypeFilter(item, typeKey, hub.types)).length;
  const visibleTypes = hub.types.filter((t) => !t.deleted_at);
  const listClass = compact ? "flex flex-wrap gap-1.5" : "flex flex-col gap-0.5";
  const tabBase = compact
    ? "inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs"
    : "flex min-h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs";
  const activeClass = compact
    ? "border-primary bg-primary-soft font-semibold text-primary"
    : "bg-primary-soft font-semibold text-primary";
  const idleClass = compact
    ? "border-border bg-surface text-muted hover:text-foreground"
    : "text-foreground/80 hover:bg-surface-hover hover:text-foreground";

  return (
    <div ref={tabsNavigation.ref} onKeyDown={tabsNavigation.onKeyDown} role="tablist"
      aria-orientation={compact ? "horizontal" : "vertical"} aria-label="Tipos de ficha" className={listClass}>
      <button id="codex-tab-all" role="tab" type="button" data-motion="filter" data-kind="all"
        aria-selected={hub.kind === "all"} tabIndex={hub.kind === "all" ? 0 : -1} aria-controls="codex-panel"
        onClick={() => hub.chooseKind("all")} disabled={!hub.context}
        className={`${tabBase} ${hub.kind === "all" ? activeClass : idleClass}`}>
        {!compact && <Layers size={13} aria-hidden="true" className="shrink-0" />}
        <span className={compact ? "" : "flex-1 truncate"}>Todos</span>
        <span className="tabular-nums text-[11px]">{hub.entities.length}</span>
      </button>
      {visibleTypes.map((type) => {
        const count = activeCount(type.id);
        const selected = hub.kind === type.id || hub.kind === type.slug;
        const kindValue = type.is_system ? type.slug : type.id;
        if (!selected && count === 0 && !["character", "location", "lore"].includes(type.slug)) return null;
        return (
          <button key={type.id} id={`codex-tab-${kindValue}`} role="tab" type="button" data-motion="filter"
            data-kind={kindValue} aria-selected={selected} tabIndex={selected ? 0 : -1} aria-controls="codex-panel"
            onClick={() => hub.chooseKind(kindValue)} disabled={!hub.context}
            className={`${tabBase} ${selected ? activeClass : idleClass}`}>
            <CodexTypeIcon name={type.icon} size={13} />
            <span className={compact ? "" : "flex-1 truncate"}>{type.plural_name}</span>
            <span className="tabular-nums text-[11px]">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
