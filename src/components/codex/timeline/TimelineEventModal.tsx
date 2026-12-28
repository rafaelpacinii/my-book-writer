import { TimelineParticipants } from "./TimelineParticipants";
import { useChapters } from "@/hooks/useChapters";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { parseTimelineEntityIds } from "@/utils/worldbuildingDisplay";
import type { CodexEntity } from "@/types/codex";
import type { CreateTimelineEventInput, TimelineEvent } from "@/types/worldbuilding";

interface Props {
  isOpen: boolean;
  initial: TimelineEvent | null;
  entities: CodexEntity[];
  busy: boolean;
  bookId?: string | null;
  error: string | null;
  onClose: () => void;
  onSave: (input: CreateTimelineEventInput) => void;
}

export function TimelineEventModal({ isOpen, initial, entities, bookId, error, busy, onClose, onSave }: Props) {
  const { chapters } = useChapters(initial ? initial.origin_book_id ?? initial.book_id : bookId);
  const [chapter, setChapter] = useState(initial?.chapter_id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [era, setEra] = useState(initial?.era_label ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [selected, setSelected] = useState<string[]>(() => parseTimelineEntityIds(initial?.entity_ids_json));
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initial ? "Editar evento da linha do tempo" : "Novo evento na linha do tempo"}>
      <form className="flex flex-col gap-3.5" onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSave({ title: title.trim(), era_label: era.trim(), description: description.trim(), chapter_id: chapter || null, entity_ids: selected });
      }}>
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Título do evento
          <input type="text" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: A Queda de Númenor"
            className="h-9 rounded-lg border border-control-border bg-surface px-3 text-sm font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Data ou Era ficcional
          <input type="text" maxLength={120} value={era} onChange={(e) => setEra(e.target.value)}
            placeholder="Ex.: Segunda Era, Ano 3319"
            className="h-9 rounded-lg border border-control-border bg-surface px-3 text-sm font-normal" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-foreground">Descrição
          <textarea rows={3} maxLength={8000} value={description} onChange={(e) => setDescription(e.target.value)}
            className="rounded-lg border border-control-border bg-surface p-2.5 text-sm font-normal" />
        </label>
        {error && <p role="alert">{error}</p>}
        {chapters.length > 0 && (
          <select aria-label="Capítulo vinculado" value={chapter} onChange={e => setChapter(e.target.value)}
            className="h-9 rounded-lg border border-control-border bg-surface px-3 text-sm">
            <option value="">Sem capítulo</option>
            {chapters.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        )}
        <TimelineParticipants entities={entities} selected={selected} toggle={toggle} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={busy || !title.trim()}>{busy ? "Salvando..." : "Salvar evento"}</Button>
        </div>
      </form>
    </Modal>
  );
}
