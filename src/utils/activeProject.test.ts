import { describe, expect, it } from "vitest";
import { isCodexProjectPickerRoute, resolveActiveProject } from "./activeProject";

describe("activeProject", () => {
  it("allows transient Codex project picking only on /home and /library root", () => {
    expect(isCodexProjectPickerRoute("/home", null)).toBe(true);
    expect(isCodexProjectPickerRoute("/library", null)).toBe(true);
    expect(isCodexProjectPickerRoute("/settings", null)).toBe(false);
    expect(isCodexProjectPickerRoute("/books/new", null)).toBe(false);
    const libraryUniverse = resolveActiveProject("/library", new URLSearchParams("universeId=u1"));
    expect(isCodexProjectPickerRoute("/library", libraryUniverse)).toBe(false);
  });

  it("resolves book, series, universe and editor chapter accurately", () => {
    expect(resolveActiveProject("/books/editor", new URLSearchParams("bookId=b1&chapterId=c2"))).toEqual({
      kind: "book", id: "b1", chapterId: "c2", isExpandedRoute: false,
    });
    expect(resolveActiveProject("/library", new URLSearchParams("seriesId=s1"))).toEqual({
      kind: "series", id: "s1", chapterId: null, isExpandedRoute: false,
    });
    expect(resolveActiveProject("/codex", new URLSearchParams("universeId=u1"))).toEqual({
      kind: "universe", id: "u1", chapterId: null, isExpandedRoute: true,
    });
  });
});
