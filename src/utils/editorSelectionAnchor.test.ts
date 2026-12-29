import { describe, expect, it } from "vitest";
import { computeSelectionDirection, mapGlobalOffsetToSpan } from "@/utils/editorSelectionAnchor";

describe("editorSelectionAnchor (Lote C)", () => {
  it("computes selection direction accurately for forward, backward and collapsed offsets", () => {
    expect(computeSelectionDirection(10, 20)).toBe("forward");
    expect(computeSelectionDirection(20, 10)).toBe("backward");
    expect(computeSelectionDirection(10, 10)).toBe("none");
  });

  it("maps global offsets across 96 repeated paragraphs and rejects out-of-bounds values", () => {
    const paragraph = "Já era manhã na outra margem. A água cobria as pedras.";
    const lengths = Array.from({ length: 96 }, () => paragraph.length);

    expect(mapGlobalOffsetToSpan(lengths, 42 * paragraph.length + 7)).toEqual({ index: 42, offset: 7 });
    expect(mapGlobalOffsetToSpan(lengths, 42 * paragraph.length + 12)).toEqual({ index: 42, offset: 12 });
    expect(mapGlobalOffsetToSpan(lengths, 96 * paragraph.length)).toEqual({ index: 95, offset: paragraph.length });
    expect(mapGlobalOffsetToSpan(lengths, 96 * paragraph.length + 1)).toBeNull();
    expect(mapGlobalOffsetToSpan(lengths, -1)).toBeNull();
    expect(mapGlobalOffsetToSpan([], 0)).toBeNull();
  });
});
