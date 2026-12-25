import { NewChapterButton } from "./ChaptersSectionHeader";

export function EmptyChaptersNotice({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-3 py-12 text-center">
      <h3 className="font-serif text-2xl text-foreground">Seu primeiro capítulo</h3>
      <p className="mt-2 mb-5 text-sm text-muted">Comece pelo prólogo ou vá direto ao primeiro capítulo.</p>
      <NewChapterButton onClick={onCreate} />
    </div>
  );
}
