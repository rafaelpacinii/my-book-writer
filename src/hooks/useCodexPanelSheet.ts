import { useEffect, useState } from "react";
import { getCodexSheet } from "@/lib/api/codex";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export function useCodexPanelSheet(scope: CodexScopeInput | null, entityId: string | null) {
  const [sheet, setSheet] = useState<CodexSheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!scope || !entityId) { setSheet(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError(null);
    void getCodexSheet(scope, entityId)
      .then((res) => { if (active) setSheet(res); })
      .catch(() => { if (active) { setSheet(null); setError("Esta ficha foi removida ou está indisponível."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope, entityId]);

  return { sheet, error, loading };
}
