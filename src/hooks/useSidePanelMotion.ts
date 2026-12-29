import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  DEFAULT_PANEL_ENTER_MS,
  DEFAULT_PANEL_EXIT_MS,
  isMatchingPanelTransitionEvent,
  panelFallbackDurationMs,
  resolveSidePanelTransition,
  type SidePanelMode,
  type SidePanelSide,
  type SidePanelState,
} from "@/utils/sidePanelMotion";

export interface UseSidePanelMotionOptions {
  isOpen: boolean;
  side: SidePanelSide;
  mode: SidePanelMode;
  routeKey: string;
  instantExit?: boolean;
  enterMs?: number;
  exitMs?: number;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useSidePanelMotion(options: UseSidePanelMotionOptions) {
  const {
    isOpen,
    side,
    mode,
    routeKey,
    instantExit = false,
    enterMs = DEFAULT_PANEL_ENTER_MS,
    exitMs = DEFAULT_PANEL_EXIT_MS,
  } = options;

  const [state, setState] = useState<SidePanelState>(() => (isOpen ? "open" : "closed"));
  const [settled, setSettled] = useState<boolean>(() => isOpen);
  const [closingMode, setClosingMode] = useState<SidePanelMode>(mode);

  const stateRef = useRef<SidePanelState>(isOpen ? "open" : "closed");
  const generationRef = useRef(0);
  const pendingCloseGenRef = useRef<number | null>(null);
  const routeKeyRef = useRef(routeKey);
  const frameRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useLayoutEffect(() => {
    const routeChanged = routeKeyRef.current !== routeKey;
    routeKeyRef.current = routeKey;
    const reducedMotion = prefersReducedMotion();

    const transition = resolveSidePanelTransition({
      current: stateRef.current,
      isOpen,
      reducedMotion,
      instantExit,
      routeChanged,
    });

    if (transition.next === "closing" && stateRef.current !== "closing") {
      setClosingMode(mode);
    }

    if (!transition.bumpGeneration && transition.next === stateRef.current) {
      if (isOpen && reducedMotion) setSettled(true);
      return;
    }

    clearTimers();
    const gen = transition.bumpGeneration ? ++generationRef.current : generationRef.current;
    pendingCloseGenRef.current = transition.next === "closing" ? gen : null;

    stateRef.current = transition.next;
    setState(transition.next);
    setSettled(transition.settled);

    if (transition.scheduleOpenFrame) {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = requestAnimationFrame(() => {
          if (generationRef.current !== gen) return;
          stateRef.current = "open";
          setState("open");
          settleTimerRef.current = window.setTimeout(() => {
            if (generationRef.current !== gen || stateRef.current !== "open") return;
            setSettled(true);
          }, panelFallbackDurationMs(enterMs));
        });
      });
    } else if (transition.next === "open" && !transition.settled) {
      settleTimerRef.current = window.setTimeout(() => {
        if (generationRef.current !== gen || stateRef.current !== "open") return;
        setSettled(true);
      }, panelFallbackDurationMs(enterMs));
    }

    if (transition.scheduleExitFallback) {
      exitTimerRef.current = window.setTimeout(() => {
        if (generationRef.current !== gen || stateRef.current !== "closing") return;
        pendingCloseGenRef.current = null;
        stateRef.current = "closed";
        setState("closed");
        setSettled(false);
      }, panelFallbackDurationMs(exitMs));
    }
  }, [isOpen, routeKey, instantExit, enterMs, exitMs, mode, clearTimers]);

  const onTransitionEnd = useCallback((event: React.TransitionEvent<HTMLElement>) => {
    const currentGen = generationRef.current;
    if (event.target !== event.currentTarget) return;
    if (stateRef.current === "open" && event.propertyName === "transform") {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      setSettled(true);
      return;
    }
    if (
      stateRef.current === "closing"
      && pendingCloseGenRef.current !== null
      && isMatchingPanelTransitionEvent(pendingCloseGenRef.current, currentGen, true, event.propertyName)
    ) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      pendingCloseGenRef.current = null;
      stateRef.current = "closed";
      setState("closed");
      setSettled(false);
    }
  }, []);

  const isMounted = state !== "closed" || isOpen;
  const effectiveMode: SidePanelMode = state === "closing" ? closingMode : mode;

  return {
    state,
    settled,
    isMounted,
    effectiveMode,
    onTransitionEnd,
    panelAttrs: {
      "data-side-panel": side,
      "data-panel-state": state,
      "data-panel-mode": effectiveMode,
      "data-panel-settled": settled && state === "open" ? "true" : undefined,
      inert: state === "closing" ? true : undefined,
    },
  };
}
