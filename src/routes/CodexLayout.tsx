import { Outlet } from "react-router";
import { CodexWorkspace } from "@/components/codex/CodexWorkspace";

export function CodexLayout() {
  return (
    <CodexWorkspace>
      <Outlet />
    </CodexWorkspace>
  );
}
