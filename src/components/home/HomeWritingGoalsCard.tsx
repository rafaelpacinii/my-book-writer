import { Target } from "lucide-react";
import { useWritingGoals } from "@/hooks/useWritingGoals";

function ProgressBar({ label, current, target }: { label: string; current: number; target: number }) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="text-muted">
          {current.toLocaleString("pt-BR")} / {target.toLocaleString("pt-BR")} palavras ({pct}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function HomeWritingGoalsCard({ profileId, latestBookId, latestBookTitle }: {
  profileId?: string;
  latestBookId?: string;
  latestBookTitle?: string;
}) {
  const { summary } = useWritingGoals(profileId, latestBookId);
  if (!summary || (summary.daily_word_goal <= 0 && summary.book_word_goal <= 0)) return null;

  return (
    <section aria-label="Metas de escrita" className="mt-6 flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2">
        <Target size={16} className="text-primary" aria-hidden="true" />
        <h2 className="text-sm font-bold text-foreground">Metas de escrita</h2>
      </div>
      {summary.daily_word_goal > 0 && (
        <ProgressBar label="Meta de hoje" current={summary.today_words} target={summary.daily_word_goal} />
      )}
      {summary.book_word_goal > 0 && latestBookTitle && (
        <ProgressBar label={`Livro: ${latestBookTitle}`} current={summary.book_total_words} target={summary.book_word_goal} />
      )}
    </section>
  );
}
