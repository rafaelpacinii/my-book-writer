import { useSyncExternalStore } from "react";

const MOBILE_QUERY = "(max-width: 699px)";

function subscribe(listener: () => void) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

export function useMobileViewport(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
