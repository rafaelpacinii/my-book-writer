import { Plus, Save, Undo2, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ActionPopover } from "@/components/shared/ActionPopover";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import styles from "@/components/codex/sheet/dossier.module.css";

export function StructureToolbar({ editor, editing, onSave }: { editor: CodexStructureEditor; editing: boolean; onSave?: () => Promise<void> }) {
  return (
    <div className={styles.structureToolbar}>
      <h2 className="text-sm font-bold text-foreground">Dados da ficha</h2>
      <div className="flex flex-wrap items-center gap-2">
        {editing && !editor.readOnly && <>
          <Button variant="outline" disabled={editor.busy || editor.items.length >= 64} onClick={() => editor.open({ kind: "category" })}>
            <Plus size={15} aria-hidden="true" />Nova categoria
          </Button>
          <Button onClick={() => void (onSave ? onSave() : editor.save())} disabled={!editor.dirty} isLoading={editor.busy} loadingLabel="Salvando campos…">
            <Save size={15} aria-hidden="true" />Salvar campos
          </Button>
        </>}
        {!editor.readOnly && (
          <ActionPopover label="Opções da ficha">
            <Button variant="ghost" disabled={editor.dirty || editor.busy || Boolean(editor.error)} onClick={editor.openTemplate}>
              <Copy size={16} aria-hidden="true" />Salvar como modelo
            </Button>
            {editing && <Button variant="ghost" disabled={!editor.dirty || editor.busy}
              onClick={() => editor.askRemove({ kind: "reset" })}>
              <Undo2 size={16} aria-hidden="true" />Descartar alterações nos campos
            </Button>}
          </ActionPopover>
        )}
      </div>
    </div>
  );
}
