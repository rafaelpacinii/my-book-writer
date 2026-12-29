import { useState } from "react";
import { Plus } from "lucide-react";
import type { CodexDocumentEditorState } from "@/hooks/useCodexDocumentEditor";

export function CodexDocVersionControls({ ed }: { ed: CodexDocumentEditorState }) {
  const [label, setLabel] = useState("");
  if (ed.archived) return null;

  const submitSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    void ed.createSnapshot(label).then(() => setLabel(""));
  };

  return (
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
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
          <Plus size={14} aria-hidden="true" />Salvar
        </button>
      </form>
    </>
  );
}
