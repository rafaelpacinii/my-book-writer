import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StructureToolbar } from "@/components/codex/sheet/StructureToolbar";
import { CategoryTabs } from "@/components/codex/sheet/CategoryTabs";
import { CategoryPanel } from "@/components/codex/sheet/CategoryPanel";
import { StructureDialogs } from "@/components/codex/sheet/StructureDialogs";
import { TemplateSaveDialog } from "@/components/codex/sheet/TemplateSaveDialog";
import { useCodexCategoryTabs } from "@/hooks/useCodexCategoryTabs";
import { isFieldFilled } from "@/utils/codexDossier";
import type { CodexStructureEditor } from "@/hooks/useCodexStructure";
import type { CodexEntity, CodexScopeInput, CodexSheet } from "@/types/codex";
import styles from "@/components/codex/sheet/dossier.module.css";

interface Props {
  sheet: CodexSheet;
  scope: CodexScopeInput;
  editor: CodexStructureEditor;
  editing: boolean;
  showEmpty?: boolean;
  onToggleEmpty?: () => void;
  onToggleEditing: () => void;
  onSaveFields?: () => Promise<void>;
  entities: CodexEntity[];
}

export function SheetFields({ sheet, scope, editor, editing, showEmpty = false, onToggleEmpty, onToggleEditing, onSaveFields, entities }: Props) {
  const filled = editor.items.filter((c) => c.fields.some((f) => isFieldFilled(f.field_type, f.value, f.id)));
  const emptyCount = editor.items.length - filled.length;
  const visible = editing || showEmpty ? editor.items : filled;
  const tabs = useCodexCategoryTabs(visible.map((item) => item.key), editor.select);
  const allEmptyRead = !editing && !showEmpty && filled.length === 0;

  return (
    <section className={styles.fields} aria-label="Dados da ficha">
      <StructureToolbar editor={editor} editing={editing} onSave={onSaveFields} />
      {editor.dirty && <p className="mb-4 text-xs text-muted">Alterações não salvas nos campos. Salve antes de criar um modelo.</p>}
      {editor.error && <p role="alert" className="mb-4 text-sm text-danger">{editor.error}</p>}
      {allEmptyRead ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-sm text-muted">Nenhum campo preenchido nesta ficha.</p>
          {!editor.readOnly && (
            <Button type="button" variant="outline" className="min-h-9 px-3 text-xs" onClick={onToggleEditing}>
              <Pencil size={14} aria-hidden="true" />Editar ficha
            </Button>
          )}
          {emptyCount > 0 && onToggleEmpty && (
            <button type="button" onClick={onToggleEmpty} className="text-xs font-medium text-primary hover:underline">
              Ver categorias vazias ({emptyCount})
            </button>
          )}
        </div>
      ) : (
        <>
          <CategoryTabs editor={editor} tabs={tabs} visibleItems={visible} editing={editing}
            hiddenEmptyCount={!editing ? emptyCount : 0} showEmpty={showEmpty} onToggleEmpty={onToggleEmpty} />
          {editor.active ? <CategoryPanel key={editor.active.key} editor={editor} editing={editing}
            onToggleEditing={onToggleEditing} scope={scope} entity={sheet.entity.id} entities={entities}
            panelId={`${tabs.id}-panel`} tabId={`${tabs.id}-${editor.active.key}`} /> : (
            <p className="py-8 text-center text-sm text-muted">Esta ficha ainda não possui categorias.</p>
          )}
        </>
      )}
      <p role="status" className="mt-4 text-xs text-muted">{editor.announcement}</p>
      <StructureDialogs editor={editor} />
      {editor.templateOpen && <TemplateSaveDialog scope={scope} entity={sheet.entity.id}
        onClose={editor.closeTemplate} onSaved={editor.templateSaved} />}
    </section>
  );
}
