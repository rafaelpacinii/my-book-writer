import { useEffect, useState } from "react";
import { listEntityAppearances } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import type { CodexScopeInput } from "@/types/codex";
import type { EntityAppearance } from "@/types/worldbuilding";

export function useEntityAppearances(scope: CodexScopeInput, entityId: string) {
  const [appearances, setAppearances] = useState<EntityAppearance[]>([]);
  const scopeKey = `${scope.profile_id}:${scope.book_id ?? ""}:${scope.universe_id ?? ""}`;

  useEffect(() => {
    let active = true;
    const load = () => {
      void listEntityAppearances(scope, entityId)
        .then((list) => { if (active) setAppearances(list); })
        .catch(() => { if (active) setAppearances([]); });
    };
    load();
    const unsub = subscribeDataChanges((change) => {
      if (change === "books" || change === "codex" || change === "restore") load();
    });
    return () => { active = false; unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, entityId]);

  return appearances;
}
