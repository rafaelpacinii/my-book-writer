import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { useWritingGoals } from "@/hooks/useWritingGoals";

export function WritingGoalsSettingsCard() {
  const { profile } = useProfile();
  const { summary, isSaving, saveGoals } = useWritingGoals(profile?.id);
  const [value, setValue] = useState("0");
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    if (summary) setValue(String(summary.daily_word_goal));
  }, [summary]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, Math.floor(Number(value) || 0));
    void saveGoals({ daily_word_goal: parsed }).then(() => setSavedMsg(true));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2">
        <Target size={16} className="text-primary" aria-hidden="true" />
        <h3 className="text-sm font-bold text-foreground">Meta diária de escrita</h3>
      </div>
      <p className="text-xs text-muted">
        Defina quantas palavras deseja escrever por dia (0 desativa a meta). Hoje: {summary?.today_words ?? 0} palavras.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input type="number" min={0} max={1000000} aria-label="Meta diária de palavras"
          value={value} onChange={(e) => { setValue(e.target.value); setSavedMsg(false); }}
          className="h-9 w-40 rounded-lg border border-control-border bg-background px-3 text-sm text-foreground" />
        <button type="submit" disabled={isSaving}
          className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
          {isSaving ? "Salvando..." : "Salvar meta"}
        </button>
        {savedMsg && <span role="status" className="text-xs font-medium text-success">Meta diária salva.</span>}
      </div>
    </form>
  );
}
