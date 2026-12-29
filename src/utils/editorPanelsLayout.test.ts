import { describe, expect, it } from "vitest";
import { computeEditorPanelsLayout } from "./editorPanelsLayout";

describe("editorPanelsLayout", () => {
  it("docks both left Codex and right panel at 1440px with compact menu", () => {
    const result = computeEditorPanelsLayout({
      containerWidth: 1392,
      isFocusMode: false,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: true,
      rightWidth: 360,
      lastOpenedSide: "right",
    });
    expect(result).toMatchObject({
      codexMode: "fixed",
      rightMode: "fixed",
      codexSuppressed: false,
      rightSuppressed: false,
      isSurfaceInert: false,
    });
  });

  it("enforces exact 559/560/561px threshold with both panels open", () => {
    const base = { isFocusMode: false, codexOpen: true, codexWidth: 340, rightOpen: true, rightWidth: 360, lastOpenedSide: "left" as const };
    const at561 = computeEditorPanelsLayout({ ...base, containerWidth: 340 + 360 + 561 });
    const at560 = computeEditorPanelsLayout({ ...base, containerWidth: 340 + 360 + 560 });
    const at559 = computeEditorPanelsLayout({ ...base, containerWidth: 340 + 360 + 559 });
    expect(at561.codexMode).toBe("fixed");
    expect(at560.codexMode).toBe("fixed");
    expect(at559.codexMode).toBe("overlay");
    expect(at559.rightMode).toBe("fixed");
    expect(at559.rightBehindOverlay).toBe(true);
    expect(at559.isSurfaceInert).toBe(true);
  });

  it("allows only one overlay when neither panel fits alongside the other", () => {
    const leftTop = computeEditorPanelsLayout({
      containerWidth: 800,
      isFocusMode: false,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: true,
      rightWidth: 360,
      lastOpenedSide: "left",
    });
    expect(leftTop.codexMode).toBe("overlay");
    expect(leftTop.rightMode).toBe("fixed");
    expect(leftTop.rightSuppressed).toBe(true);
    expect(leftTop.codexSuppressed).toBe(false);

    const rightTop = computeEditorPanelsLayout({
      containerWidth: 800,
      isFocusMode: false,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: true,
      rightWidth: 360,
      lastOpenedSide: "right",
    });
    expect(rightTop.rightMode).toBe("overlay");
    expect(rightTop.codexMode).toBe("fixed");
    expect(rightTop.codexSuppressed).toBe(true);
    expect(rightTop.rightSuppressed).toBe(false);
  });

  it("reserves the collapsed right rail when only Codex is open", () => {
    const at560 = computeEditorPanelsLayout({
      containerWidth: 340 + 48 + 560,
      isFocusMode: false,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: false,
      lastOpenedSide: "left",
    });
    const at559 = computeEditorPanelsLayout({
      containerWidth: 340 + 48 + 559,
      isFocusMode: false,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: false,
      lastOpenedSide: "left",
    });
    expect(at560.codexMode).toBe("fixed");
    expect(at559.codexMode).toBe("overlay");
    expect(at559.rightBehindOverlay).toBe(true);
  });

  it("hides right panel in focus mode while preserving left Codex", () => {
    const focus = computeEditorPanelsLayout({
      containerWidth: 900,
      isFocusMode: true,
      codexOpen: true,
      codexWidth: 340,
      rightOpen: true,
      lastOpenedSide: "right",
    });
    expect(focus.rightVisible).toBe(false);
    expect(focus.codexMode).toBe("fixed");
    expect(focus.isSurfaceInert).toBe(false);
  });

  it("checks exact 559/560/561px threshold for right panel alone", () => {
    const base = { isFocusMode: false, codexOpen: false, codexWidth: 340, rightOpen: true, rightWidth: 360, lastOpenedSide: "right" as const };
    expect(computeEditorPanelsLayout({ ...base, containerWidth: 360 + 561 }).rightMode).toBe("fixed");
    expect(computeEditorPanelsLayout({ ...base, containerWidth: 360 + 560 }).rightMode).toBe("fixed");
    expect(computeEditorPanelsLayout({ ...base, containerWidth: 360 + 559 }).rightMode).toBe("overlay");
  });
});
