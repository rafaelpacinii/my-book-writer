import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatShortcutLabel } from "@/utils/keyboardShortcuts";
import type { EditorShortcuts } from "@/types/settings";

interface Props {
  shortcuts: EditorShortcuts;
  onReset: () => void;
}

const SHORTCUT_LABELS: Array<{ key: keyof EditorShortcuts; label: string; desc: string }> = [
  { key: "save", label: "Salvar capítulo", desc: "Grava as alterações imediatamente no banco" },
  { key: "focusMode", label: "Modo foco", desc: "Oculta barras e menus para imersão" },
  { key: "versionsDrawer", label: "Histórico de versões", desc: "Abre o painel lateral de snapshots" },
  { key: "reviewDrawer", label: "Painel de revisão", desc: "Abre anotações e comentários" },
  { key: "newChapter", label: "Novo capítulo", desc: "Abre o modal rápido para adicionar capítulo" },
];

export function KeyboardShortcutsSection({ shortcuts, onReset }: Props) {
  const [restored, setRestored] = useState(false);

  return (
    <div className="flex w-full flex-col gap-5 select-none">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Atalhos do Editor</h3>
            <p className="text-xs text-muted">Comandos rápidos aplicados neste dispositivo.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              Este dispositivo · aplica na hora
            </span>
            <Button variant="outline" onClick={() => { onReset(); setRestored(true); }} className="flex items-center gap-1.5 !h-8 text-xs">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restaurar padrões</span>
            </Button>
          </div>
        </div>
        {restored && <p role="status" className="text-xs font-medium text-success">Atalhos restaurados para o padrão.</p>}

        <div className="divide-y divide-border">
          {SHORTCUT_LABELS.map((item) => (
            <div key={item.key} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-xs font-bold text-foreground">{item.label}</p>
                <p className="text-[11px] text-muted">{item.desc}</p>
              </div>
              <kbd className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1 font-mono text-xs font-bold text-foreground shadow-2xs">
                {formatShortcutLabel(shortcuts[item.key])}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

