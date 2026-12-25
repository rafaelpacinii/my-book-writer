import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { useWritingGoals } from "@/hooks/useWritingGoals";

export function BookGoalField({ profileId, bookId }: { profileId?: string; bookId: string }) {
  const { summary, isSaving, saveGoals } = useWritingGoals(profileId, bookId);
  const [goal, setGoal] = useState("0");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (summary) setGoal(String(summary.book_word_goal));
  }, [summary]);

  const handleSave = () => {
    const parsed = Math.max(0, Math.floor(Number(goal) || 0));
    setError(null);
    void saveGoals({ book_id: bookId, book_word_goal: parsed })
      .then(() => setSaved(true))
      .catch((failure: unknown) => {
        setError(failure instanceof Error && failure.message ? failure.message : "Não foi possível salvar a meta do livro.");
      });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-primary" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">Meta de palavras do livro</h2>
        </div>
        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          Esta obra · ação própria
        </span>
      </div>
      <p className="text-xs text-muted">
        Atual: {(summary?.book_total_words ?? 0).toLocaleString("pt-BR")} palavras. Deixe 0 para não definir meta. Salva separadamente do formulário acima.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input type="number" min={0} max={10000000} aria-label="Meta de palavras do livro"
          value={goal} onChange={(e) => { setGoal(e.target.value); setSaved(false); setError(null); }}
          className="h-10 w-40 rounded-lg border border-control-border bg-background px-3 text-sm text-foreground" />
        <button type="button" disabled={isSaving} onClick={handleSave}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-control-border bg-surface px-4 text-xs font-bold text-foreground hover:bg-surface-hover disabled:opacity-50">
          {isSaving ? "Salvando..." : "Atualizar meta"}
        </button>
        {saved && <span role="status" className="text-xs font-medium text-success">Meta do livro salva.</span>}
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
