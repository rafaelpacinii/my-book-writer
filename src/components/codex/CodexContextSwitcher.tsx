import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, Orbit } from "lucide-react";
import { CodexContextPopover } from "@/components/codex/CodexContextPopover";
import { contextKey } from "@/utils/codexHub";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexContextSwitcher({ hub, compact = false }: { hub: CodexHub; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const activeKey = hub.context ? contextKey(hub.context) : "";
  const Icon = hub.context?.kind === "book" ? BookOpen : Orbit;
  const meta = !hub.context ? "Selecionar contexto"
    : hub.context.is_archived ? `${hub.context.kind === "universe" ? "Universo" : hub.context.kind === "series" ? "Série" : "Livro"} · Arquivado`
      : hub.context.kind === "universe" ? "Universo" : hub.context.kind === "series" ? "Série" : "Livro avulso";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative z-10 flex w-full flex-col gap-1">
      {!compact && <span className="px-1 text-[11px] font-semibold text-muted">Códice de</span>}
      <button ref={triggerRef} type="button" data-motion="toggle"
        aria-label="Trocar universo ou livro" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-2.5 text-left hover:border-control-border ${compact ? "min-h-9 py-1" : "min-h-11 py-1.5"}`}>
        <Icon size={15} aria-hidden="true" className="shrink-0 text-primary" />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-xs font-semibold text-foreground">
            {hub.context?.name ?? "Escolher mundo"}
          </span>
          {!compact && <span className="truncate text-[10px] text-muted">{meta}</span>}
        </span>
        <ChevronDown size={14} aria-hidden="true"
          className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <CodexContextPopover contexts={hub.contexts} activeKey={activeKey}
          onSelect={(key) => { setOpen(false); hub.chooseContext(key); }}
          onOpenDirectory={() => { setOpen(false); hub.openDirectory(); }} />
      )}
    </div>
  );
}
