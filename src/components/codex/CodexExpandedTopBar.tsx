import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { CodexContextSwitcher } from "@/components/codex/CodexContextSwitcher";
import { useCodexBackTarget } from "@/hooks/useCodexBackTarget";
import { useCodexPanel } from "@/hooks/useCodexPanel";
import type { CodexHub } from "@/hooks/useCodexHub";

export function CodexExpandedTopBar({ hub }: { hub: CodexHub }) {
  const panel = useCodexPanel();
  const project = hub.project;
  const fallbackHref = project
    ? project.kind === "book"
      ? `/books/view?bookId=${encodeURIComponent(project.id)}`
      : `/library?${project.kind}Id=${encodeURIComponent(project.id)}`
    : "/library";
  const rawOrigin = panel.originHref && !panel.originHref.startsWith("/codex") ? panel.originHref : null;
  const back = useCodexBackTarget(rawOrigin, fallbackHref);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4">
      <div className="flex min-w-0 items-center gap-3">
        <Link to={back.href} data-motion="back"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-surface-hover">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>{back.label}</span>
        </Link>
        <h1 className="truncate font-display text-2xl leading-none text-foreground">Códice</h1>
      </div>
      {hub.context && (
        <div className="w-48 shrink-0"><CodexContextSwitcher hub={hub} compact /></div>
      )}
    </header>
  );
}
