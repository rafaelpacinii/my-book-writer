import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ChapterPlotEntityFields } from "./ChapterPlotEntityFields";
import { PLOT_STATUS_LABELS, PLOT_STATUS_ORDER, type ChapterPlotMetadata, type ChapterPlotStatus, type UpdateChapterPlotInput } from "@/types/worldbuilding";
import type { CodexEntity } from "@/types/codex";

interface Props {
  isOpen: boolean;
  chapterTitle: string;
  initial?: ChapterPlotMetadata;
  entities: CodexEntity[];
  isSaving: boolean;
  error?: string;
  onClose: () => void;
  onSave: (input: UpdateChapterPlotInput) => void;
}

export function ChapterPlotModal({ isOpen, chapterTitle, initial, entities, isSaving, error, onClose, onSave }: Props) {
  const [status, setStatus] = useState<ChapterPlotStatus>(initial?.plot_status ?? "draft");
  const [act, setAct] = useState(initial?.plot_act ?? "Ato 1");
  const [synopsis, setSynopsis] = useState(initial?.synopsis ?? "");
  const [povId, setPovId] = useState(initial?.pov_entity_id ?? "");
  const [locId, setLocId] = useState(initial?.location_entity_id ?? "");
  const [linked, setLinked] = useState<string[]>(initial?.linked_entity_ids ?? []);

  const toggleLinked = (id: string) =>
    setLinked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Trama e vínculos — ${chapterTitle}`}>
      <form className="flex flex-col gap-3.5" onSubmit={(e) => {
        e.preventDefault();
        if (!isSaving) onSave({ plot_status: status, plot_act: act, synopsis, pov_entity_id: povId || null, location_entity_id: locId || null, linked_entity_ids: linked });
      }}>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Status
            <select value={status} onChange={(e) => setStatus(e.target.value as ChapterPlotStatus)}
              className="h-9 rounded-lg border border-control-border bg-surface px-2.5 text-sm font-normal">
              {PLOT_STATUS_ORDER.map((s) => <option key={s} value={s}>{PLOT_STATUS_LABELS[s]}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Ato / Parte
            <input type="text" value={act} onChange={(e) => setAct(e.target.value)} maxLength={80}
              className="h-9 rounded-lg border border-control-border bg-surface px-2.5 text-sm font-normal" />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Sinopse da cena
          <textarea rows={3} value={synopsis} onChange={(e) => setSynopsis(e.target.value)} maxLength={4000}
            className="rounded-lg border border-control-border bg-surface p-2.5 text-sm font-normal" />
        </label>
        <ChapterPlotEntityFields entities={entities} povId={povId} onPovChange={setPovId}
          locId={locId} onLocChange={setLocId} linked={linked} onToggleLinked={toggleLinked} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={isSaving}>{isSaving ? "Salvando..." : "Salvar trama"}</Button>
        </div>
      </form>
    </Modal>
  );
}
