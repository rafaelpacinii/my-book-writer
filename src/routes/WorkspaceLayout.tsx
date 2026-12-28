import { Outlet } from "react-router";
import { AppShell } from "@/components/shared/AppShell";
import { CodexPanelProvider } from "@/components/shared/CodexPanelProvider";

export function WorkspaceLayout() {
  return (
    <CodexPanelProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </CodexPanelProvider>
  );
}
