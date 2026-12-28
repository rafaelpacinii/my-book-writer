import type { CodexField } from "@/types/codex";

export interface SplitCodexFields {
  scalars: Array<{ id: string; label: string; value: string }>;
  longs: Array<{ id: string; label: string; text?: string; tags?: string[] }>;
  refs: Array<{ id: string; label: string; ids: string[] }>;
}

export function splitFilledCodexFields(fields: CodexField[]): SplitCodexFields {
  const scalars: SplitCodexFields["scalars"] = [];
  const longs: SplitCodexFields["longs"] = [];
  const refs: SplitCodexFields["refs"] = [];

  for (const field of fields) {
    if (field.field_type === "document") continue;
    let val: unknown;
    try { val = JSON.parse(field.value_json); } catch { continue; }
    if (field.field_type === "short_text" && typeof val === "string" && val.trim()) {
      scalars.push({ id: field.id, label: field.label, value: val.trim() });
    } else if (field.field_type === "scale" && typeof val === "number" && val > 0) {
      scalars.push({ id: field.id, label: field.label, value: String(val) });
    } else if (field.field_type === "long_text" && typeof val === "string" && val.trim()) {
      longs.push({ id: field.id, label: field.label, text: val.trim() });
    } else if (field.field_type === "tags" && Array.isArray(val) && val.length > 0) {
      longs.push({ id: field.id, label: field.label, tags: val.filter((t): t is string => typeof t === "string") });
    } else if (field.field_type === "reference" && Array.isArray(val) && val.length > 0) {
      refs.push({ id: field.id, label: field.label, ids: val.filter((id): id is string => typeof id === "string") });
    }
  }
  return { scalars, longs, refs };
}
