import { useCallback, useEffect, useRef, useState } from "react";
import { listEntityAppearances } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import type { CodexScopeInput } from "@/types/codex";
import type { EntityAppearance } from "@/types/worldbuilding";

export interface EntityAppearancesState {
  items: EntityAppearance[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useEntityAppearances(scope: CodexScopeInput, entityId: string): EntityAppearancesState {
  const [items, setItems] = useState<EntityAppearance[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const scopeKey = `${scope.profile_id}:${scope.book_id ?? ""}:${scope.universe_id ?? ""}:${scope.series_id ?? ""}`;

  const load = useCallback(() => {
    const requestId = ++seqRef.current;
    setLoading(true);
    setError(null);
    void listEntityAppearances(scopeRef.current, entityId)
      .then((list) => {
        if (seqRef.current !== requestId) return;
        setItems(list);
        setLoading(false);
      })
      .catch((failure: unknown) => {
        if (seqRef.current !== requestId) return;
        setError(failure instanceof Error && failure.message
          ? failure.message
          : "Não foi possível carregar as aparições no manuscrito.");
        setLoading(false);
      });
  }, [entityId]);

  useEffect(() => {
    load();
    const unsub = subscribeDataChanges((change) => {
      if (change === "books" || change === "codex" || change === "restore") load();
    });
    return () => {
      seqRef.current += 1;
      unsub();
    };
  }, [scopeKey, load]);

  return { items, isLoading, error, retry: load };
}
