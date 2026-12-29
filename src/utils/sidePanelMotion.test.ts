import { describe, expect, it } from "vitest";
import {
  isMatchingPanelTransitionEvent,
  panelFallbackDurationMs,
  resolveSidePanelTransition,
} from "./sidePanelMotion";

describe("sidePanelMotion", () => {
  it("opens from closed via opening frame when motion is enabled", () => {
    expect(resolveSidePanelTransition({
      current: "closed",
      isOpen: true,
      reducedMotion: false,
      instantExit: false,
      routeChanged: false,
    })).toEqual({
      next: "opening",
      bumpGeneration: true,
      scheduleOpenFrame: true,
      scheduleExitFallback: false,
      settled: false,
    });
  });

  it("closes via closing state with fallback timer and bumps generation", () => {
    expect(resolveSidePanelTransition({
      current: "open",
      isOpen: false,
      reducedMotion: false,
      instantExit: false,
      routeChanged: false,
    })).toEqual({
      next: "closing",
      bumpGeneration: true,
      scheduleOpenFrame: false,
      scheduleExitFallback: true,
      settled: false,
    });
  });

  it("reverses cleanly when reopened mid-close and invalidates stale transitionend", () => {
    const reopen = resolveSidePanelTransition({
      current: "closing",
      isOpen: true,
      reducedMotion: false,
      instantExit: false,
      routeChanged: false,
    });
    expect(reopen).toEqual({
      next: "open",
      bumpGeneration: true,
      scheduleOpenFrame: false,
      scheduleExitFallback: false,
      settled: false,
    });
    expect(isMatchingPanelTransitionEvent(1, 2, true, "transform")).toBe(false);
    expect(isMatchingPanelTransitionEvent(2, 2, true, "transform")).toBe(true);
    expect(isMatchingPanelTransitionEvent(2, 2, false, "transform")).toBe(false);
    expect(isMatchingPanelTransitionEvent(2, 2, true, "background-color")).toBe(false);
  });

  it("snaps immediately under reduced motion", () => {
    expect(resolveSidePanelTransition({
      current: "closed",
      isOpen: true,
      reducedMotion: true,
      instantExit: false,
      routeChanged: false,
    })).toMatchObject({ next: "open", settled: true, scheduleOpenFrame: false });

    expect(resolveSidePanelTransition({
      current: "open",
      isOpen: false,
      reducedMotion: true,
      instantExit: false,
      routeChanged: false,
    })).toMatchObject({ next: "closed", scheduleExitFallback: false });
  });

  it("closes immediately on instantExit or route change when closed", () => {
    expect(resolveSidePanelTransition({
      current: "open",
      isOpen: false,
      reducedMotion: false,
      instantExit: true,
      routeChanged: false,
    })).toMatchObject({ next: "closed", bumpGeneration: true, scheduleExitFallback: false });

    expect(resolveSidePanelTransition({
      current: "closing",
      isOpen: false,
      reducedMotion: false,
      instantExit: false,
      routeChanged: true,
    })).toMatchObject({ next: "closed", bumpGeneration: true, scheduleExitFallback: false });
  });

  it("adds safety padding to fallback timer durations", () => {
    expect(panelFallbackDurationMs(180)).toBe(240);
    expect(panelFallbackDurationMs(200)).toBe(260);
  });
});
