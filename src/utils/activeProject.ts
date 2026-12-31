import type { CodexProjectKind, CodexScopeInput } from "@/types/codex";

export interface ActiveProjectRef {
  kind: CodexProjectKind;
  id: string;
  chapterId: string | null;
  isExpandedRoute: boolean;
}

export function resolveActiveProject(
  pathname: string,
  searchParams: URLSearchParams,
): ActiveProjectRef | null {
  const isExpandedRoute = pathname.startsWith("/codex");
  const bookId = searchParams.get("bookId")
    || (pathname === "/books/view" ? searchParams.get("id") : null);
  const seriesId = searchParams.get("seriesId");
  const universeId = searchParams.get("universeId");
  const chapterId = pathname === "/books/editor" ? searchParams.get("chapterId") : null;

  if (pathname === "/library" || isExpandedRoute) {
    if (bookId) return { kind: "book", id: bookId, chapterId: null, isExpandedRoute };
    if (seriesId) return { kind: "series", id: seriesId, chapterId: null, isExpandedRoute };
    if (universeId) return { kind: "universe", id: universeId, chapterId: null, isExpandedRoute };
    return null;
  }

  if (pathname.startsWith("/books/") && pathname !== "/books/new") {
    if (bookId) return { kind: "book", id: bookId, chapterId, isExpandedRoute: false };
    return null;
  }

  return null;
}

export function isCodexProjectPickerRoute(
  pathname: string,
  routeProject: ActiveProjectRef | null,
): boolean {
  if (routeProject) return false;
  return pathname === "/home" || pathname === "/library";
}

export function projectToScopeInput(profileId: string, project: ActiveProjectRef): CodexScopeInput {
  if (project.kind === "book") return { profile_id: profileId, book_id: project.id };
  if (project.kind === "series") return { profile_id: profileId, series_id: project.id };
  return { profile_id: profileId, universe_id: project.id };
}

export function projectRouteKey(project: Pick<ActiveProjectRef, "kind" | "id">): string {
  return `${project.kind}:${project.id}`;
}
