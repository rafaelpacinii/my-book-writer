import { useState } from "react";

export function useChapterSubmit() {
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(save: () => Promise<void>) {
    if (busy) return;
    setFailed(false);
    setBusy(true);
    try {
      await save();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return { busy, failed, submit };
}
