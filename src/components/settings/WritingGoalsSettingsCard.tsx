import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { useWritingGoals } from "@/hooks/useWritingGoals";

export function WritingGoalsSettingsCard() {
  const { profile } = useProfile();
  const { summary, isSaving, saveGoals } = useWritingGoals(profile?.id);
  const [value, setValue] = useState("0");
  const [savedMsg, setSavedMsg] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (summary) setValue(String(summary.daily_word_goal));
  }, [summary]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, Math.floor(Number(value) || 0));
    setError(null);
    void saveGoals({ daily_word_goal: parsed })
      .then(() => setSavedMsg(true))
      .catch((failure: unknown) => {
        setError(failure instanceof Error && failure.message ? failure.message : "Não foi possível salvar a meta diária.");
      });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground">Meta diária de escrita</h3>
        </div>
        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          Este perfil · salva ao confirmar
        </span>
      </div>
      <p className="text-xs text-muted">
        Soma palavras escritas hoje em todas as suas obras (0 desativa). Metas por obra ficam em Configurações do livro. Hoje: {summary?.today_words ?? 0} palavras.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input type="number" min={0} max={1000000} aria-label="Meta diária de palavras"
          value={value} onChange={(e) => { setValue(e.target.value); setSavedMsg(false); setError(null); }}
          className="h-9 w-40 rounded-lg border border-control-border bg-background px-3 text-sm text-foreground" />
        <button type="submit" disabled={isSaving}
          className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
          {isSaving ? "Salvando..." : "Salvar meta"}
        </button>
        {savedMsg && <span role="status" className="text-xs font-medium text-success">Meta diária salva.</span>}
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </form>
  );
}
