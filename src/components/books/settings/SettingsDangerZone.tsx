import { Trash2 } from "lucide-react";

interface Props {
  bookTitle: string;
  onDeleteClick: () => void;
}

export function SettingsDangerZone({ bookTitle, onDeleteClick }: Props) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-danger/35 bg-danger-soft/20 p-5 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-sm font-bold text-foreground">
          Excluir “{bookTitle}”
        </h2>
        <p className="mt-1 text-xs text-muted">
          Move este livro e seus capítulos para a lixeira deste dispositivo. Outras obras não são afetadas.
        </p>
      </div>
      <button
        type="button"
        onClick={onDeleteClick}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-danger bg-surface px-4 text-xs font-bold text-danger shadow-xs transition-colors hover:bg-danger hover:text-danger-foreground"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        <span>Excluir livro</span>
      </button>
    </div>
  );
}
