import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { useWritingGoals } from "@/hooks/useWritingGoals";

export function BookGoalField({ profileId, bookId }: { profileId?: string; bookId: string }) {
  const { summary, isSaving, saveGoals } = useWritingGoals(profileId, bookId);
  const [goal, setGoal] = useState("0");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (summary) setGoal(String(summary.book_word_goal));
  }, [summary]);

  const handleSave = () => {
    const parsed = Math.max(0, Math.floor(Number(goal) || 0));
    void saveGoals({ book_id: bookId, book_word_goal: parsed }).then(() => setSaved(true));
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center gap-2">
        <Target size={15} className="text-primary" aria-hidden="true" />
        <h3 className="text-xs font-bold text-foreground">Meta de palavras do livro</h3>
      </div>
      <p className="text-xs text-muted">
        Atual: {(summary?.book_total_words ?? 0).toLocaleString("pt-BR")} palavras. Deixe 0 para não definir meta.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input type="number" min={0} max={10000000} aria-label="Meta de palavras do livro"
          value={goal} onChange={(e) => { setGoal(e.target.value); setSaved(false); }}
          className="h-9 w-40 rounded-lg border border-control-border bg-surface px-3 text-sm text-foreground" />
        <button type="button" disabled={isSaving} onClick={handleSave}
          className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3.5 text-xs font-bold text-foreground hover:bg-surface-hover disabled:opacity-50">
          {isSaving ? "Salvando..." : "Atualizar meta"}
        </button>
        {saved && <span role="status" className="text-xs font-medium text-success">Meta do livro salva.</span>}
      </div>
    </div>
  );
}
