import { Link } from "react-router";
import { Archive, Search, X } from "lucide-react";
import { useCodexProjectPickerData } from "@/hooks/useCodexProjectPickerData";
import { CodexProjectIcon } from "./CodexProjectIcon";
import type { CodexPanelStore } from "@/hooks/useCodexPanelStore";
import styles from "./codexPanel.module.css";

export function CodexPanelProjectPicker({ panel }: { panel: CodexPanelStore }) {
  const vm = useCodexProjectPickerData(panel.profileId);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={styles.searchArea}>
        <p className="m-0 text-[11px] text-muted">Escolha um projeto do perfil para consultar sem sair desta página.</p>
        <div className="relative flex items-center">
          <Search size={14} aria-hidden="true" className="pointer-events-none absolute left-2.5 text-muted" />
          <input type="search" value={vm.search} onChange={(e) => vm.setSearch(e.target.value)}
            aria-label="Buscar projetos do perfil" placeholder="Buscar universo, série ou livro..."
            className="h-8 w-full rounded-lg border border-control-border bg-background pl-8 pr-8 text-xs text-foreground" />
          {vm.search && (
            <button type="button" aria-label="Limpar busca de projetos" onClick={() => vm.setSearch("")}
              className="absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:text-foreground">
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className={styles.scroll}>
        {vm.error ? (
          <div role="alert" className="text-xs text-danger">
            <p>{vm.error}</p>
            <button type="button" onClick={() => void vm.retry()} className="mt-1 underline">Tentar novamente</button>
          </div>
        ) : vm.isLoading ? (
          <p role="status" className="text-xs text-muted">Carregando projetos…</p>
        ) : vm.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <p className="text-xs font-semibold text-foreground">{vm.total === 0 ? "Nenhum projeto ainda." : "Nenhum projeto encontrado."}</p>
            <p className="text-[11px] text-muted">{vm.total === 0 ? "Crie um universo, uma série ou um livro na Biblioteca." : `Sem resultados para “${vm.search.trim()}”.`}</p>
            {vm.total === 0 && <Link to="/library" onClick={panel.closePanel} className="text-xs font-semibold text-primary hover:underline">Ir para a Biblioteca</Link>}
          </div>
        ) : (
          <ul aria-label="Projetos do perfil" className="flex flex-col gap-1">
            {vm.items.map((item) => (
              <li key={`${item.kind}:${item.id}`}>
                <button type="button" data-motion="list-item" onClick={() => panel.selectTransientProject({ kind: item.kind, id: item.id })} className={styles.row}>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-background"><CodexProjectIcon kind={item.kind} hasCover={item.hasCover} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-foreground">{item.name}</span>
                    <span className="flex items-center gap-1 text-[11px] text-muted">
                      <span>{item.typeLabel}</span>
                      {item.isArchived && <span className="inline-flex items-center gap-0.5"><Archive size={10} aria-hidden="true" />Arquivado</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
