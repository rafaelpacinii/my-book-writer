import { getCodexTypeIcon } from "@/components/codex/codexIcons";
import { createElement } from "react";

interface Props {
  name?: string | null;
  size?: number;
  strokeWidth?: number;
}

export function CodexTypeIcon({ name, size = 16, strokeWidth }: Props) {
  return createElement(getCodexTypeIcon(name), {
    size,
    strokeWidth,
    "aria-hidden": true,
  });
}
