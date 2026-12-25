import React from "react";
import type { IndexedDiffPart } from "@/utils/textDiff";

interface Props {
  parts: IndexedDiffPart[];
  activeChangeIndex: number;
}

export function DiffUnifiedView({ parts, activeChangeIndex }: Props) {
  if (parts.length === 0) {
    return (
      <div className="py-24 text-center text-sm text-muted">
        Nenhum conteúdo para comparar ou os textos são idênticos.
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-8 lg:p-12 font-serif text-base leading-relaxed whitespace-pre-wrap select-text text-foreground">
      {parts.map((part, idx) => {
        const isActive = Boolean(part.changeIndex && part.changeIndex === activeChangeIndex);

        if (part.type === "added") {
          return (
            <ins
              key={idx}
              data-change-id={part.changeIndex ? `change-${part.changeIndex}` : undefined}
              className={`bg-success-soft text-success underline decoration-success/70 decoration-dotted underline-offset-2 rounded-[2px] transition-colors duration-150 ${
                isActive ? "ring-2 ring-primary ring-offset-2" : ""
              }`}
            >
              <span className="sr-only">Adicionado: </span>
              {part.value}
            </ins>
          );
        }

        if (part.type === "removed") {
          return (
            <del
              key={idx}
              data-change-id={part.changeIndex ? `change-${part.changeIndex}` : undefined}
              className={`bg-danger-soft text-danger line-through rounded-[2px] transition-colors duration-150 ${
                isActive ? "ring-2 ring-danger ring-offset-2" : ""
              }`}
            >
              <span className="sr-only">Removido: </span>
              {part.value}
            </del>
          );
        }

        return <span key={idx}>{part.value}</span>;
      })}
    </div>
  );
}

