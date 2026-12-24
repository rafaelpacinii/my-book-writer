import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/shared/ErrorState";

export function States() {
  const [mode, setMode] = useState("success");
  return (
    <section id="states">
      <h2>03 · Estados</h2>
      <div className="row">
        <Badge>Rascunho</Badge>
        <Badge tone="primary">Em edição</Badge>
        <Badge tone="success">Revisado</Badge>
        <Badge tone="warning">Revisão pendente</Badge>
        <Badge tone="danger">Falha ao salvar</Badge>
      </div>
      <Select compact label="Simular estado da coleção" value={mode}
        onChange={event => setMode(event.target.value)}>
        <option value="success">Com dados</option>
        <option value="loading">Carregando</option>
        <option value="empty">Coleção vazia</option>
        <option value="filtered">Busca sem resultados</option>
        <option value="error">Erro recuperável</option>
      </Select>
      <LoadingRegion isLoading={mode === "loading"} label="Carregando capítulos"
        skeleton={<Skeleton style={{ height: 88 }} />}>
        {mode === "error" ? (
          <ErrorState message="Não foi possível carregar os capítulos."
            onRetry={() => setMode("success")} />
        ) : (
          <div className="row" role="status">
            {mode === "success" && <h3>01 · A margem do rio</h3>}
            {mode === "empty" && <p>Este livro ainda não tem capítulos.</p>}
            {mode === "filtered" && <p>Nenhum capítulo encontrado para “Porto”.</p>}
            {mode !== "success" && (
              <Button variant="outline" onClick={() => setMode("success")}>
                {mode === "empty" ? "Criar capítulo de exemplo" : "Limpar busca"}
              </Button>
            )}
          </div>
        )}
      </LoadingRegion>
    </section>
  );
}
