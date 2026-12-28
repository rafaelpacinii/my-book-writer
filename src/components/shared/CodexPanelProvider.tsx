import type { ReactNode } from "react";
import { CodexPanelContext } from "@/hooks/useCodexPanel";
import { useCodexPanelStore } from "@/hooks/useCodexPanelStore";

export function CodexPanelProvider({ children }: { children: ReactNode }) {
  const store = useCodexPanelStore();
  return (
    <CodexPanelContext.Provider value={store}>
      {children}
    </CodexPanelContext.Provider>
  );
}
