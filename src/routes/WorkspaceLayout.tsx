import { Outlet } from "react-router";
import { AppShell } from "@/components/shared/AppShell";

export function WorkspaceLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
