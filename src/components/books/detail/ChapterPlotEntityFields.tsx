import type { CodexEntity } from "@/types/codex";

interface Props {
  entities: CodexEntity[];
  povId: string;
  onPovChange: (id: string) => void;
  locId: string;
  onLocChange: (id: string) => void;
  linked: string[];
  onToggleLinked: (id: string) => void;
}

export function ChapterPlotEntityFields({
  entities, povId, onPovChange, locId, onLocChange, linked, onToggleLinked,
}: Props) {
  const characters = entities.filter((e) => e.kind === "character");
  const locations = entities.filter((e) => e.kind === "location");

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Personagem POV
          <select value={povId} onChange={(e) => onPovChange(e.target.value)}
            className="h-9 rounded-lg border border-control-border bg-surface px-2.5 text-sm font-normal">
            <option value="">Nenhum</option>
            {characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Local da cena
          <select value={locId} onChange={(e) => onLocChange(e.target.value)}
            className="h-9 rounded-lg border border-control-border bg-surface px-2.5 text-sm font-normal">
            <option value="">Nenhum</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </div>
      {entities.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-xs font-bold text-foreground">Fichas presentes no capítulo</legend>
          <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border p-2">
            {entities.map((item) => (
              <label key={item.id} className="inline-flex items-center gap-1.5 rounded-md bg-surface-hover px-2 py-1 text-xs">
                <input type="checkbox" checked={linked.includes(item.id)} onChange={() => onToggleLinked(item.id)} />
                <span>{item.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
