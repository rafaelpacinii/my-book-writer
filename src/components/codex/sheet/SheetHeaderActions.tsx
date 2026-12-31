import { Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CodexDossierState } from "@/hooks/useCodexDossier";
import styles from "@/components/codex/sheet/dossier.module.css";

export function SheetHeaderActions({ archived, dossier }: { archived: boolean; dossier: CodexDossierState }) {
  if (archived) return null;
  return (
    <div className={styles.heroActions}>
      <Button type="button" variant={dossier.editingFields ? "outline" : "primary"} className="min-h-9 px-3 text-xs"
        aria-pressed={dossier.editingFields} onClick={dossier.toggleEditingFields}>
        {dossier.editingFields
          ? <><Check size={14} aria-hidden="true" />Concluir edição</>
          : <><Pencil size={14} aria-hidden="true" />Editar ficha</>}
      </Button>
      {dossier.editingFields && (
        <Button type="button" variant="outline" className="min-h-9 px-3 text-xs"
          aria-expanded={dossier.activePanel === "identity"}
          onClick={(event) => dossier.togglePanel("identity", event.currentTarget)}>
          Editar identidade
        </Button>
      )}
    </div>
  );
}
