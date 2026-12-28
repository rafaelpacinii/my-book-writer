import type { CodexEntity } from "@/types/codex";

export function TimelineParticipants({ entities, selected, toggle }: {
  entities: CodexEntity[];
  selected: string[];
  toggle: (id: string) => void;
}) {
  if (!entities.length) return null;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-xs font-bold text-foreground">Personagens e lugares envolvidos</legend>
      <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border p-2">
        {entities.map((item) => (
          <label key={item.id} className="inline-flex items-center gap-1.5 rounded-md bg-surface-hover px-2 py-1 text-xs">
            <input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
            <span>{item.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
