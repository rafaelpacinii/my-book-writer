import { useRef, type KeyboardEvent } from "react";
import type { CodexFilterKind } from "@/types/codex";

export function useCodexTabs(onChange: (kind: CodexFilterKind) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)') ?? []);
    const current = buttons.findIndex((button) => button === event.target);
    if (current < 0) return;
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : event.key === "ArrowRight" || event.key === "ArrowDown" ? (current + 1) % buttons.length
        : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (current + buttons.length - 1) % buttons.length : -1;
    if (next < 0) return;
    const nextButton = buttons[next];
    const nextKind = nextButton.dataset.kind;
    event.preventDefault();
    nextButton.focus();
    if (nextKind) onChange(nextKind);
  };
  return { ref, onKeyDown };
}
