import type { RefObject } from "react";
import { Input } from "@/components/ui/Input";

interface Props {
  titleRef?: RefObject<HTMLInputElement | null>;
  title: string;
  setTitle: (val: string) => void;
  titleError?: string | null;
  author: string;
  setAuthor: (val: string) => void;
  isDirty: boolean;
}

export function SettingsInfoFields({ titleRef, title, setTitle, titleError, author, setAuthor, isDirty }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Identificação e vínculos</h2>
          <p className="text-xs text-muted">Alterações afetam apenas esta obra.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            Esta obra · salva ao confirmar
          </span>
          {isDirty && (
            <span role="status" className="rounded-full border border-warning/40 bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning">
              Alterações não salvas
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Input
          ref={titleRef}
          label="Título do livro"
          placeholder="Ex: O lugar onde o tempo demora"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={titleError ?? undefined}
        />
        <Input
          label="Autor"
          placeholder="Ex: Helena Duarte"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          hint="Independente do perfil local; use nome ou pseudônimo."
        />
      </div>
    </div>
  );
}
