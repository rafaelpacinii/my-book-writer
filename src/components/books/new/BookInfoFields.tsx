import type { RefObject } from "react";
import { Input } from "@/components/ui/Input";

interface Props {
  titleRef?: RefObject<HTMLInputElement | null>;
  title: string;
  setTitle: (val: string) => void;
  titleError?: string | null;
  author: string;
  setAuthor: (val: string) => void;
}

export function BookInfoFields({ titleRef, title, setTitle, titleError, author, setAuthor }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Identificação e vínculos</h2>
          <p className="text-xs text-muted">Usado na capa, folha de rosto e catálogo.</p>
        </div>
        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          Nova obra · salva ao criar
        </span>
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
