import { useWritingGoals } from "@/hooks/useWritingGoals";
import styles from "./home.module.css";

function ProgressBar({ label, current, target }: { label: string; current: number; target: number }) {
  const percent = Math.min(100, Math.round((current / target) * 100));
  return (
    <div className={styles.metric}>
      <div>
        <strong title={label}>{label}</strong>
        <span>{current.toLocaleString("pt-BR")} de {target.toLocaleString("pt-BR")} palavras · {percent}%</span>
      </div>
      <div className={styles.track} aria-hidden="true"><div style={{ width: `${percent}%` }} /></div>
    </div>
  );
}

interface Props {
  profileId?: string;
  latestBookId?: string;
  latestBookTitle?: string;
}

export function HomeWritingGoalsCard({ profileId, latestBookId, latestBookTitle }: Props) {
  const { summary } = useWritingGoals(profileId, latestBookId);
  if (!summary) return null;
  const daily = summary.daily_word_goal > 0;
  const book = summary.book_word_goal > 0 && latestBookTitle;
  if (!daily && !book) return null;

  return (
    <section aria-label="Metas de escrita" className={styles.goals}>
      <h2>Metas de escrita</h2>
      {daily && <ProgressBar label="Hoje" current={summary.today_words} target={summary.daily_word_goal} />}
      {book && <ProgressBar label={book} current={summary.book_total_words} target={summary.book_word_goal} />}
    </section>
  );
}
