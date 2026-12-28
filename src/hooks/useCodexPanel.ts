import { createContext, useContext } from "react";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";

export const CodexPanelContext = createContext<CodexPanelStore | null>(null);

export function useCodexPanel(): CodexPanelStore {
  const ctx = useContext(CodexPanelContext);
  if (!ctx) {
    throw new Error("useCodexPanel deve ser usado dentro de CodexPanelProvider.");
  }
  return ctx;
}
