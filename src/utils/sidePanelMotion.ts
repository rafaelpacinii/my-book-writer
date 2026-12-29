export type SidePanelSide = "left" | "right" | "top";
export type SidePanelState = "closed" | "opening" | "open" | "closing";
export type SidePanelMode = "fixed" | "overlay";

export interface SidePanelTransitionInput {
  current: SidePanelState;
  isOpen: boolean;
  reducedMotion: boolean;
  instantExit: boolean;
  routeChanged: boolean;
}

export interface SidePanelTransitionResult {
  next: SidePanelState;
  bumpGeneration: boolean;
  scheduleOpenFrame: boolean;
  scheduleExitFallback: boolean;
  settled: boolean;
}

export const DEFAULT_PANEL_ENTER_MS = 200;
export const DEFAULT_PANEL_EXIT_MS = 180;
export const PANEL_FALLBACK_PADDING_MS = 60;

export function panelFallbackDurationMs(durationMs: number): number {
  return Math.max(0, durationMs) + PANEL_FALLBACK_PADDING_MS;
}

export function isMatchingPanelTransitionEvent(
  eventGeneration: number,
  currentGeneration: number,
  isSelfTarget: boolean,
  propertyName: string,
): boolean {
  if (!isSelfTarget) return false;
  if (eventGeneration !== currentGeneration) return false;
  return propertyName === "transform" || propertyName === "opacity" || propertyName === "grid-template-rows";
}

export function resolveSidePanelTransition(input: SidePanelTransitionInput): SidePanelTransitionResult {
  const { current, isOpen, reducedMotion, instantExit, routeChanged } = input;

  if (routeChanged && !isOpen) {
    return {
      next: "closed",
      bumpGeneration: current !== "closed",
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    };
  }

  if (isOpen) {
    if (reducedMotion) {
      return {
        next: "open",
        bumpGeneration: current !== "open",
        scheduleOpenFrame: false,
        scheduleExitFallback: false,
        settled: true,
      };
    }
    if (current === "closed") {
      return {
        next: "opening",
        bumpGeneration: true,
        scheduleOpenFrame: true,
        scheduleExitFallback: false,
        settled: false,
      };
    }
    if (current === "closing") {
      return {
        next: "open",
        bumpGeneration: true,
        scheduleOpenFrame: false,
        scheduleExitFallback: false,
        settled: false,
      };
    }
    return {
      next: current,
      bumpGeneration: false,
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    };
  }

  // Closing
  if (current === "closed") {
    return {
      next: "closed",
      bumpGeneration: false,
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    };
  }
  if (reducedMotion || instantExit) {
    return {
      next: "closed",
      bumpGeneration: true,
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    };
  }
  if (current === "closing") {
    return {
      next: "closing",
      bumpGeneration: false,
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    };
  }
  return {
    next: "closing",
    bumpGeneration: true,
    scheduleOpenFrame: false,
    scheduleExitFallback: true,
    settled: false,
  };
}
