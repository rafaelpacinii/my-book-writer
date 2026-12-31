import type { CodexTemplate } from "@/types/codex";

function preview(json: string) {
  try {
    const categories: unknown = JSON.parse(json);
    if (!Array.isArray(categories)) return null;
    return categories.map((item: unknown) => {
      if (!item || typeof item !== "object" || !("name" in item) || typeof item.name !== "string"
        || !("fields" in item) || !Array.isArray(item.fields)) throw new Error();
      const labels = item.fields.flatMap((field: unknown) => field && typeof field === "object"
        && "label" in field && typeof field.label === "string" ? [field.label] : []);
      return { name: item.name, labels };
    });
  } catch { return null; }
}

export function ModelPreview({ model }: { model: CodexTemplate }) {
  const categories = preview(model.schema_json);
  const totalFields = categories ? categories.reduce((sum, cat) => sum + cat.labels.length, 0) : 0;

  return (
    <>
      <h2 className="break-words font-display text-2xl">{model.name}</h2>
      <p className="text-xs text-muted">
        Prévia da estrutura{categories ? ` · ${categories.length} ${categories.length === 1 ? "seção" : "seções"} · ${totalFields} ${totalFields === 1 ? "campo" : "campos"}` : ""}
      </p>
      {categories ? categories.map(({ name, labels }, i) => (
        <div key={i} className="border-b border-border pb-3">
          <h3 className="break-words text-sm font-semibold">{name}</h3>
          <p className="mt-1 break-words text-xs leading-relaxed text-muted">{labels.join(" · ") || "Sem campos"}</p>
        </div>
      )) : <p role="alert">Não foi possível ler as categorias deste modelo.</p>}
      <p className="text-xs text-muted">Alterar ou remover um modelo não altera fichas já criadas.</p>
    </>
  );
}
