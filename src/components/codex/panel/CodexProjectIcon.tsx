import { BookOpen, Layers, Orbit } from "lucide-react";

export function CodexProjectIcon({ kind, hasCover }: { kind: "universe" | "series" | "book"; hasCover: boolean }) {
  if (kind === "universe") return <Orbit size={15} className="text-primary" aria-hidden="true" />;
  if (kind === "series") return <Layers size={15} className="text-primary" aria-hidden="true" />;
  return (
    <span className={`inline-flex h-7 w-5 shrink-0 items-center justify-center rounded-[3px] border border-border ${hasCover ? "bg-primary-soft text-primary" : "bg-surface text-muted"}`} aria-hidden="true">
      <BookOpen size={12} />
    </span>
  );
}
