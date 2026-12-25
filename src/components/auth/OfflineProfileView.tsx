import React, { useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { OfflineProfileHeader } from "./OfflineProfileHeader";

interface Props {
  onBack: () => void;
  onSubmit: (name: string) => void;
  isLoading?: boolean;
  saveError?: string | null;
}

export function OfflineProfileView({ onBack, onSubmit, isLoading, saveError }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Informe seu nome ou pseudônimo de autor.");
      inputRef.current?.focus();
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div className="flex flex-col w-full max-w-[496px] mx-auto py-4">
      <button
        type="button"
        onClick={onBack}
        disabled={isLoading}
        className="inline-flex items-center gap-1.5 self-start text-[13px] font-bold text-foreground hover:text-primary transition-colors cursor-pointer mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar</span>
      </button>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-busy={Boolean(isLoading)}>
        <OfflineProfileHeader />
        <Input
          ref={inputRef}
          label="Nome ou pseudônimo de autor"
          placeholder="Ex: Helena Duarte"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(null); }}
          error={error ?? undefined}
          hint="Salvo apenas neste dispositivo. Você pode alterar depois no menu lateral."
          autoFocus
        />
        {saveError && <p role="alert" className="text-sm text-danger">{saveError}</p>}
        <div className="flex flex-col gap-3 mt-2">
          <Button type="submit" variant="primary" isLoading={Boolean(isLoading)} loadingLabel="Salvando perfil…"
            className="w-full !h-[44px] !text-[13px] !font-bold rounded-[8px]">
            Começar a escrever
          </Button>
          <p className="text-xs text-muted text-center mt-1">
            Seus livros e perfil ficam salvos apenas neste dispositivo, sem exigir internet.
          </p>
        </div>
      </form>
    </div>
  );
}
