import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/lib/branding/tokens.css";
import "@/styles/globals.css";
import "@/lib/editor/bookTypography.css";
import "@/components/shared/workspace.css";
import "@/components/shared/sidebar.css";
import "@/components/shared/book-object.css";
import "@/components/library/explorer.css";
import "@/components/shared/interactions.css";
import "@/components/shared/titlebar.css";
import "@/components/ui/select.css";
import "@/components/library/controls.css";
import "@/components/shared/branding.css";
import { App } from "@/App";

const root = document.getElementById("root");
if (!root) throw new Error("Elemento #root não encontrado.");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
