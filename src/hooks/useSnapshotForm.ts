import { useState, type FormEvent } from "react";
import { useHistoryAction } from "@/hooks/useHistoryAction";

export function useSnapshotForm(
  onCreate: (description?: string) => Promise<void>,
  draft?: string,
  onDraftChange?: (value: string) => void,
) {
  const [localDescription, setLocalDescription] = useState("");
  const description = draft ?? localDescription;
  const setDescription = onDraftChange ?? setLocalDescription;
  const action = useHistoryAction();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await action.run(() => onCreate(description.trim() || undefined))) setDescription("");
  };
  return { description, setDescription, submit, ...action };
}
