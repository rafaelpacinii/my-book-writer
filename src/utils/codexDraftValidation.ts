import type { CodexFieldType, CodexJSON } from "@/types/codex";
import type {
  CodexDraftCategory,
  CodexDraftField,
  CodexDraftFieldError,
  CodexDraftPayload,
} from "@/types/codexDraft";
import { uuidV7 } from "@/utils/uuidV7";

export const CODEX_DRAFT_STEPS = [
  { key: "template", label: "Tipo e modelo" },
  { key: "identity", label: "Identidade" },
  { key: "categories", label: "Categorias" },
  { key: "images", label: "Imagens" },
  { key: "links", label: "Vínculos" },
  { key: "review", label: "Revisão" },
] as const;

export function emptyDraftPayload(): CodexDraftPayload {
  return {
    name: "",
    role: "",
    archetype: "",
    status: "",
    summary: "",
    tags: [],
    categories: [],
    staged_assets: [],
    work_links: [],
  };
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
}

export function defaultDraftValue(type: CodexFieldType): CodexJSON {
  if (type === "tags" || type === "reference") return [];
  if (type === "scale") return 0;
  if (type === "document") return { type: "doc", content: [] };
  return "";
}

export function draftCategoriesFromSchema(schemaJson: string): CodexDraftCategory[] {
  try {
    const parsed = JSON.parse(schemaJson) as Array<{
      id?: string;
      key?: string;
      name?: string;
      fields?: Array<{
        id?: string;
        key?: string;
        label?: string;
        field_type?: CodexFieldType;
        value?: CodexJSON;
        config?: Record<string, CodexJSON>;
      }>;
    }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((cat) => ({
      key: cat.id || cat.key || uuidV7(),
      name: String(cat.name ?? "Categoria"),
      fields: Array.isArray(cat.fields)
        ? cat.fields.map((f) => {
            const ft: CodexFieldType = f.field_type ?? "short_text";
            return {
              key: f.id || f.key || uuidV7(),
              label: String(f.label ?? "Campo"),
              field_type: ft,
              value: f.value !== undefined ? f.value : defaultDraftValue(ft),
              config: f.config && typeof f.config === "object" && !Array.isArray(f.config) ? f.config : {},
              document_html: ft === "document" ? "" : null,
            };
          })
        : [],
    }));
  } catch {
    return [];
  }
}

export function isDraftFieldRequired(field: CodexDraftField): boolean {
  if (typeof field.config?.required === "boolean") return field.config.required;
  return field.field_type !== "reference";
}

export function isDraftFieldFilled(field: CodexDraftField): boolean {
  switch (field.field_type) {
    case "short_text":
    case "long_text":
      return typeof field.value === "string" && field.value.trim().length > 0;
    case "tags":
    case "reference":
      return Array.isArray(field.value) && field.value.some((v) => typeof v === "string" && v.trim().length > 0);
    case "scale":
      return typeof field.value === "number" && Number.isFinite(field.value) && field.value >= 0 && field.value <= 100;
    case "document": {
      const raw = field.document_html ?? (typeof field.value === "string" ? field.value : "");
      return stripHtml(raw).length > 0;
    }
    default:
      return false;
  }
}

export function validateCodexDraft(payload: CodexDraftPayload): CodexDraftFieldError[] {
  const errors: CodexDraftFieldError[] = [];
  const trimmedName = payload.name.trim();
  if (!trimmedName || [...trimmedName].length > 160) {
    errors.push({
      category_key: "identity",
      field_key: "name",
      field_label: "Nome da ficha",
      step_key: "identity",
      message: "Informe um nome com 1 a 160 caracteres.",
    });
  }

  for (const cat of payload.categories) {
    for (const field of cat.fields) {
      const required = isDraftFieldRequired(field);
      if (!required && field.field_type !== "scale") continue;
      if (field.field_type === "scale") {
        if (!isDraftFieldFilled(field)) {
          errors.push({
            category_key: cat.key,
            field_key: field.key,
            field_label: field.label,
            step_key: "categories",
            message: `Informe um valor entre 0 e 100 em “${field.label}”.`,
          });
        }
        continue;
      }
      if (!isDraftFieldFilled(field)) {
        const message =
          field.field_type === "tags"
            ? `Adicione ao menos uma tag em “${field.label}”.`
            : field.field_type === "document"
              ? `Escreva o conteúdo de “${field.label}”.`
              : field.field_type === "reference"
                ? `Selecione ao menos uma ficha em “${field.label}”.`
                : `Preencha o campo “${field.label}”.`;
        errors.push({
          category_key: cat.key,
          field_key: field.key,
          field_label: field.label,
          step_key: "categories",
          message,
        });
      }
    }
  }
  return errors;
}

export function analyzeTemplateSwitch(
  current: CodexDraftCategory[],
  nextSchemaJson: string,
): {
  keptFields: string[];
  discardedFields: string[];
  mergedCategories: CodexDraftCategory[];
} {
  const nextCategories = draftCategoriesFromSchema(nextSchemaJson);
  const existingBySig = new Map<string, CodexDraftField>();
  const filledFields: CodexDraftField[] = [];
  for (const cat of current) {
    for (const field of cat.fields) {
      const sig = `${field.label.trim().toLocaleLowerCase("pt-BR")}::${field.field_type}`;
      existingBySig.set(sig, field);
      if (isDraftFieldFilled(field) && !(field.field_type === "scale" && field.value === 0)) {
        filledFields.push(field);
      }
    }
  }
  const keptSigs = new Set<string>();
  const keptFields: string[] = [];
  const mergedCategories = nextCategories.map((cat) => ({
    ...cat,
    fields: cat.fields.map((field) => {
      const sig = `${field.label.trim().toLocaleLowerCase("pt-BR")}::${field.field_type}`;
      const prev = existingBySig.get(sig);
      if (prev && isDraftFieldFilled(prev) && !(prev.field_type === "scale" && prev.value === 0)) {
        keptSigs.add(sig);
        keptFields.push(field.label);
        return { ...field, value: prev.value, document_html: prev.document_html ?? null };
      }
      return field;
    }),
  }));
  const discardedFields = filledFields
    .filter((f) => !keptSigs.has(`${f.label.trim().toLocaleLowerCase("pt-BR")}::${f.field_type}`))
    .map((f) => f.label);
  return { keptFields, discardedFields, mergedCategories };
}
