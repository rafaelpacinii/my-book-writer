import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ChapterTypeSelector } from "./ChapterTypeSelector";
import type { ChapterType } from "@/types/chapter";
import { getDefaultTitleForType } from "@/utils/chapterType";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, type: ChapterType, customName?: string) => Promise<void>;
}

export function NewChapterModal({ isOpen, onClose, onCreate }: Props) {
  const [type, setType] = useState<ChapterType>("standard");
  const [title, setTitle] = useState("");
  const [customName, setCustomName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = type === "standard"
      ? title.trim()
      : type === "custom"
        ? customName.trim()
        : getDefaultTitleForType(type);
    if (!finalTitle) {
      setError(type === "custom" ? "Informe o nome do capítulo." : "Informe um título.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onCreate(finalTitle, type, type === "custom" ? customName.trim() : undefined);
      setTitle(""); setType("standard"); setCustomName(""); onClose();
    } catch { setError("Não foi possível criar o capítulo. Tente novamente."); } finally { setIsSubmitting(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => { if (!isSubmitting) onClose(); }} title="Novo capítulo">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ChapterTypeSelector value={type} onChange={setType} />
        {type === "standard" && (
          <Input label="Título do capítulo" placeholder="Ex: A casa das manhãs" value={title} onChange={(e) => setTitle(e.target.value)} error={error ?? undefined} autoFocus />
        )}
        {type === "custom" && (
          <Input label="Nome do capítulo especial" placeholder="Ex: Interlúdio, Nota do Autor..." value={customName} onChange={(e) => setCustomName(e.target.value)} error={error ?? undefined} autoFocus />
        )}
        {type !== "standard" && type !== "custom" && (
          <p className="text-xs text-muted bg-surface-hover/50 p-2.5 rounded-lg border border-border">
            O capítulo será criado com o título <strong className="text-foreground">{getDefaultTitleForType(type)}</strong>.
          </p>
        )}
        {error && type !== "standard" && type !== "custom" && <p role="alert">{error}</p>}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-1">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>Criar e escrever</Button>
        </div>
      </form>
    </Modal>
  );
}
