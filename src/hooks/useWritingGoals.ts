import { useCallback, useEffect, useState } from "react";
import { getWritingGoalsSummary, updateWritingGoals } from "@/lib/api/worldbuilding";
import { subscribeDataChanges } from "@/lib/data/changes";
import type { UpdateWritingGoalsInput, WritingGoalsSummary } from "@/types/worldbuilding";

export function useWritingGoals(profileId?: string, bookId?: string | null) {
  const [summary, setSummary] = useState<WritingGoalsSummary | null>(null);
  const [isSaving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profileId) return;
    try {
      const data = await getWritingGoalsSummary(profileId, bookId ?? null);
      setSummary(data);
    } catch {
      setSummary(null);
    }
  }, [profileId, bookId]);

  useEffect(() => {
    void load();
    return subscribeDataChanges((change) => {
      if (change === "books" || change === "profile" || change === "restore") void load();
    });
  }, [load]);

  const saveGoals = useCallback(async (input: Omit<UpdateWritingGoalsInput, "profile_id">) => {
    if (!profileId) return;
    setSaving(true);
    try {
      const updated = await updateWritingGoals({ profile_id: profileId, ...input });
      setSummary(updated);
    } finally {
      setSaving(false);
    }
  }, [profileId]);

  return { summary, isSaving, saveGoals, refresh: load };
}
