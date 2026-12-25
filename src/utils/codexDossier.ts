import type { CodexEntity, CodexJSON } from "@/types/codex";
import type { DraftCategory } from "@/types/codexEditing";

export interface DerivedRelation {
  key: string;
  fieldLabel: string;
  targetId: string;
  target: CodexEntity | undefined;
}

export function parseEntityTags(tagsJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(tagsJson);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function isFieldFilled(type: string, value: CodexJSON, persistedId?: string | null): boolean {
  if (type === "document") return Boolean(persistedId);
  if (type === "scale") return typeof value === "number" && value > 0;
  if (type === "tags" || type === "reference") {
    return Array.isArray(value) && value.some((item) => typeof item === "string" && item.trim().length > 0);
  }
  return typeof value === "string" && value.trim().length > 0;
}

export function hasFilledFields(items: DraftCategory[]): boolean {
  return items.some((category) =>
    category.fields.some((field) => isFieldFilled(field.field_type, field.value, field.id)),
  );
}

export function extractRelationItems(items: DraftCategory[], entities: CodexEntity[]): DerivedRelation[] {
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const result: DerivedRelation[] = [];
  for (const category of items) {
    for (const field of category.fields) {
      if (field.field_type !== "reference" || !Array.isArray(field.value)) continue;
      for (const id of field.value) {
        if (typeof id !== "string" || !id) continue;
        result.push({
          key: `${field.key}:${id}`,
          fieldLabel: field.label,
          targetId: id,
          target: byId.get(id),
        });
      }
    }
  }
  return result;
}
