import { useEffect, useState } from "react";
import { getCodexSheet, listContextualCodexEntities } from "@/lib/api/codex";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export function useCodexPanelSheet(scope: CodexScopeInput | null, entityId: string | null) {
  const [sheet, setSheet] = useState<CodexSheet | null>(null);
  const [resolvedNames, setResolvedNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!scope || !entityId) {
      setSheet(null);
      setResolvedNames({});
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    setResolvedNames({});
    void getCodexSheet(scope, entityId)
      .then(async (res) => {
        if (!active) return;
        setSheet(res);
        const refIds = new Set<string>();
        for (const field of res.fields) {
          if (field.field_type !== "reference") continue;
          try {
            const parsed = JSON.parse(field.value_json) as unknown;
            if (Array.isArray(parsed)) {
              for (const id of parsed) if (typeof id === "string" && id.trim()) refIds.add(id.trim());
            } else if (typeof parsed === "string" && parsed.trim()) {
              refIds.add(parsed.trim());
            }
          } catch { /* ignore malformed json */ }
        }
        if (refIds.size === 0) return;
        const ids = [...refIds];
        try {
          const found = await listContextualCodexEntities({
            scope,
            entity_ids: ids,
            limit: ids.length,
            offset: 0,
          });
          if (!active) return;
          const map: Record<string, string> = {};
          for (const item of found.items) map[item.entity.id] = item.entity.name;
          setResolvedNames(map);
        } catch { /* keep fallback label */ }
      })
      .catch(() => { if (active) { setSheet(null); setError("Esta ficha foi removida ou está indisponível."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope, entityId]);

  return { sheet, resolvedNames, error, loading };
}
