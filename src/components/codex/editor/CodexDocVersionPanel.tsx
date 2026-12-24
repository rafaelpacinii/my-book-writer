import { useState } from "react";
import { Plus, X } from "lucide-react";
import { CodexDocDiffView } from "./CodexDocDiffView";
import type { CodexDocumentEditorState } from "@/hooks/useCodexDocumentEditor";

export function CodexDocVersionPanel({ ed }: { ed: CodexDocumentEditorState }) {
  const [label, setLabel] = useState("");
  if (!ed.historyOpen) return null;

  const submitSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    void ed.createSnapshot(label).then(() => setLabel(""));
  };

  return (
    <aside aria-label="Histórico do documento" className="flex h-full w-full max-w-sm shrink-0 flex-col border-l border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-foreground">Histórico de versões</h2>
        <button type="button" onClick={() => ed.setHistoryOpen(false)} aria-label="Fechar histórico"
          className="rounded p-1 text-muted hover:bg-surface-hover hover:text-foreground">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {!ed.archived && (
          <>
            <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground">
              <span>Snapshots automáticos</span>
              <input type="checkbox" checked={Boolean(ed.doc?.track_changes_enabled)}
                disabled={ed.busyVersion} onChange={() => void ed.toggleTrackChanges()} />
            </label>
            <form onSubmit={submitSnapshot} className="flex gap-2">
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)}
                placeholder="Nota da versão (opcional)" maxLength={120}
                className="h-9 min-w-0 flex-1 rounded-lg border border-control-border bg-background px-3 text-xs text-foreground" />
              <button type="submit" disabled={ed.busyVersion}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                <Plus size={14} aria-hidden="true" />Salvar
              </button>
            </form>
          </>
        )}
        {ed.historyError && <p role="alert" className="rounded-lg bg-danger-soft p-2.5 text-xs text-danger">{ed.historyError}</p>}
        {ed.selectedVersion && (
          <CodexDocDiffView version={ed.selectedVersion} diffParts={ed.diffParts} archived={ed.archived}
            busy={ed.busyVersion} onRestore={(id) => void ed.restoreVersion(id)}
            onDelete={(id) => void ed.deleteVersion(id)} onClose={() => ed.setSelectedVersion(null)} />
        )}
        {ed.versions.length === 0 ? (
          <p className="text-xs text-muted">Nenhuma versão registrada ainda. Salve uma versão manual ou edite o documento.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {ed.versions.map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => void ed.selectVersion(v.id)}
                  className={`flex w-full flex-col items-start gap-0.5 rounded-lg border p-2.5 text-left transition-colors ${
                    ed.selectedVersion?.id === v.id ? "border-primary bg-primary-soft" : "border-border bg-background hover:bg-surface-hover"
                  }`}>
                  <span className="text-xs font-bold text-foreground">Versão #{v.version_number}</span>
                  <span className="text-[11px] text-muted">{v.description || v.title} · {v.word_count} palavras</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
