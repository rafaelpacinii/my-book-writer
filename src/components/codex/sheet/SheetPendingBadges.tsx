import type { CodexDossierState } from "@/hooks/useCodexDossier";

export function SheetPendingBadges({ dossier }: { dossier: CodexDossierState }) {
  if (!dossier.identity.dirty && !dossier.editor.dirty) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-2" role="status">
      {dossier.identity.dirty && (
        <button type="button" onClick={(event) => dossier.openPanel("identity", event.currentTarget)}
          className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning">
          ● Identidade não salva
        </button>
      )}
      {dossier.editor.dirty && (
        <button type="button" onClick={() => dossier.setEditingFields(true)}
          className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning">
          ● Campos não salvos
        </button>
      )}
    </div>
  );
}
