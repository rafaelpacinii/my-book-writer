export function formatCodexFieldValue(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "string") return parsed;
    if (typeof parsed === "number") return `${parsed}%`;
    if (Array.isArray(parsed)) return parsed.join(", ");
  } catch {
    return "";
  }
  return "";
}

export function parseTimelineEntityIds(json?: string | null): string[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
