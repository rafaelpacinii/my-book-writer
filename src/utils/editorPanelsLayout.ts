export type EditorPanelSide = "left" | "right";
export type EditorPanelMode = "fixed" | "overlay";

export const MIN_EDITOR_WIDTH = 560;
export const DEFAULT_RIGHT_PANEL_WIDTH = 360;
export const COLLAPSED_RIGHT_RAIL_WIDTH = 48;

export interface EditorPanelsLayoutInput {
  containerWidth: number;
  isFocusMode: boolean;
  codexOpen: boolean;
  codexWidth: number;
  rightOpen: boolean;
  rightWidth?: number;
  collapsedRailWidth?: number;
  lastOpenedSide: EditorPanelSide;
}

export interface EditorPanelsLayoutResult {
  rightVisible: boolean;
  codexMode: EditorPanelMode;
  rightMode: EditorPanelMode;
  codexSuppressed: boolean;
  rightSuppressed: boolean;
  codexBehindOverlay: boolean;
  rightBehindOverlay: boolean;
  isSurfaceInert: boolean;
}

export function computeEditorPanelsLayout(input: EditorPanelsLayoutInput): EditorPanelsLayoutResult {
  const {
    containerWidth,
    isFocusMode,
    codexOpen,
    codexWidth,
    rightOpen,
    rightWidth = DEFAULT_RIGHT_PANEL_WIDTH,
    collapsedRailWidth = COLLAPSED_RIGHT_RAIL_WIDTH,
    lastOpenedSide,
  } = input;

  if (containerWidth <= 0) {
    return {
      rightVisible: !isFocusMode && rightOpen,
      codexMode: "fixed",
      rightMode: "fixed",
      codexSuppressed: false,
      rightSuppressed: false,
      codexBehindOverlay: false,
      rightBehindOverlay: false,
      isSurfaceInert: false,
    };
  }

  if (isFocusMode) {
    const codexOverlay = codexOpen && containerWidth - codexWidth < MIN_EDITOR_WIDTH;
    return {
      rightVisible: false,
      codexMode: codexOverlay ? "overlay" : "fixed",
      rightMode: "fixed",
      codexSuppressed: false,
      rightSuppressed: false,
      codexBehindOverlay: false,
      rightBehindOverlay: false,
      isSurfaceInert: codexOverlay,
    };
  }

  if (codexOpen && rightOpen) {
    if (containerWidth - codexWidth - rightWidth >= MIN_EDITOR_WIDTH) {
      return {
        rightVisible: true,
        codexMode: "fixed",
        rightMode: "fixed",
        codexSuppressed: false,
        rightSuppressed: false,
        codexBehindOverlay: false,
        rightBehindOverlay: false,
        isSurfaceInert: false,
      };
    }

    if (lastOpenedSide === "left") {
      const rightFitsAlone = containerWidth - rightWidth >= MIN_EDITOR_WIDTH;
      return {
        rightVisible: true,
        codexMode: "overlay",
        rightMode: "fixed",
        codexSuppressed: false,
        rightSuppressed: !rightFitsAlone,
        codexBehindOverlay: false,
        rightBehindOverlay: rightFitsAlone,
        isSurfaceInert: true,
      };
    }

    const codexFitsAlone = containerWidth - codexWidth >= MIN_EDITOR_WIDTH;
    return {
      rightVisible: true,
      codexMode: "fixed",
      rightMode: "overlay",
      codexSuppressed: !codexFitsAlone,
      rightSuppressed: false,
      codexBehindOverlay: codexFitsAlone,
      rightBehindOverlay: false,
      isSurfaceInert: true,
    };
  }

  if (codexOpen) {
    const codexOverlay = containerWidth - codexWidth - collapsedRailWidth < MIN_EDITOR_WIDTH;
    return {
      rightVisible: false,
      codexMode: codexOverlay ? "overlay" : "fixed",
      rightMode: "fixed",
      codexSuppressed: false,
      rightSuppressed: false,
      codexBehindOverlay: false,
      rightBehindOverlay: codexOverlay,
      isSurfaceInert: codexOverlay,
    };
  }

  if (rightOpen) {
    const rightOverlay = containerWidth - rightWidth < MIN_EDITOR_WIDTH;
    return {
      rightVisible: true,
      codexMode: "fixed",
      rightMode: rightOverlay ? "overlay" : "fixed",
      codexSuppressed: false,
      rightSuppressed: false,
      codexBehindOverlay: false,
      rightBehindOverlay: false,
      isSurfaceInert: rightOverlay,
    };
  }

  return {
    rightVisible: false,
    codexMode: "fixed",
    rightMode: "fixed",
    codexSuppressed: false,
    rightSuppressed: false,
    codexBehindOverlay: false,
    rightBehindOverlay: false,
    isSurfaceInert: false,
  };
}
