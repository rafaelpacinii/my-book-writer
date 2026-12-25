import React from "react";
import type { IndexedDiffPart } from "@/utils/textDiff";

interface Props {
  parts: IndexedDiffPart[];
  activeChangeIndex: number;
  leftLabel: string;
  rightLabel: string;
}

export function DiffSplitView({ parts, leftLabel, rightLabel, activeChangeIndex }: Props) {
  const leftParts = parts.filter((p) => p.type !== "added");
  const rightParts = parts.filter((p) => p.type !== "removed");

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border flex-1 min-h-0">
      <div className="p-8 overflow-y-auto flex flex-col font-serif">
        <h3 className="text-xs uppercase font-sans font-bold tracking-wider text-muted mb-4 sticky top-0 bg-background/90 py-1">
          {leftLabel}
        </h3>
        <div className="text-base leading-relaxed whitespace-pre-wrap text-foreground">
          {leftParts.map((part, idx) => (
            part.type === "removed" ? (
              <del key={idx} data-change-id={`change-${part.changeIndex}`} data-active={part.changeIndex === activeChangeIndex}
                className="data-[active=true]:ring-2 data-[active=true]:ring-danger bg-danger-soft text-danger line-through rounded-[2px]">
                <span className="sr-only">Removido: </span>
                {part.value}
              </del>
            ) : <span key={idx}>{part.value}</span>
          ))}
        </div>
      </div>

      <div className="p-8 overflow-y-auto flex flex-col font-serif">
        <h3 className="text-xs uppercase font-sans font-bold tracking-wider text-muted mb-4 sticky top-0 bg-background/90 py-1">
          {rightLabel}
        </h3>
        <div className="text-base leading-relaxed whitespace-pre-wrap text-foreground">
          {rightParts.map((part, idx) => (
            part.type === "added" ? (
              <ins key={idx} data-change-id={`change-${part.changeIndex}`} data-active={part.changeIndex === activeChangeIndex}
                className="data-[active=true]:ring-2 data-[active=true]:ring-primary bg-success-soft text-success underline decoration-success/70 decoration-dotted underline-offset-2 rounded-[2px]">
                <span className="sr-only">Adicionado: </span>
                {part.value}
              </ins>
            ) : <span key={idx}>{part.value}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

