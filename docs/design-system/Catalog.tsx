import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/shared/PageHeader";
import { Foundations } from "./Foundations";
import { Controls } from "./Controls";
import { States } from "./States";
import "@/lib/branding/tokens.css";
import "@/styles/globals.css";
import "@/components/shared/workspace.css";
import "@/components/shared/interactions.css";
import "@/components/ui/select.css";
import "./catalog.css";

function Catalog() {
  const [dark, setDark] = useState(false);
  function toggleTheme() {
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    setDark(!dark);
  }

  return (
    <main className="catalog">
      <PageHeader
        eyebrow="My Book Writer · Sistema de design"
        title="Catálogo editorial"
        description="Componentes do aplicativo com exemplos fictícios. As alterações duram só nesta página."
        actions={
          <Button variant="outline" onClick={toggleTheme}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? "Usar tema claro" : "Usar tema escuro"}
          </Button>
        }
      />
      <nav aria-label="Seções do catálogo">
        <a href="#base">01 · Identidade</a>
        <a href="#controls">02 · Controles</a>
        <a href="#states">03 · Estados</a>
      </nav>
      <Foundations dark={dark} />
      <Controls />
      <States />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Catalog />);
