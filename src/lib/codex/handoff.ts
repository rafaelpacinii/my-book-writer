import type { CodexProjectKind } from "@/types/codex";
import type { SelectionDirection } from "@/utils/editorSelectionAnchor";

const EXPAND_KEY = "mbw_codex_expand_handoff_v1";
const PANEL_RETURN_KEY = "mbw_codex_panel_return_v1";
const EDITOR_ANCHOR_KEY = "mbw_editor_return_anchor_v1";
const ORIGIN_KEY = "mbw_codex_origin_href";

export interface CodexExpandHandoff {
  profileId: string;
  projectKey: string;
  ownerKey: string | null;
  query: string;
  entityTypeFilter: string;
  favoritesOnly: boolean;
  statusFilter: string;
  coverageKind: CodexProjectKind | null;
  coverageId: string | null;
  selectedEntityId: string | null;
  listScrollTop: number;
}

export interface CodexPanelReturnState {
  profileId: string;
  projectKey: string;
  query: string;
  entityTypeFilter: string;
  favoritesOnly: boolean;
  statusFilter: string;
  coverageKind: CodexProjectKind | null;
  coverageId: string | null;
  selectedEntityId: string | null;
  panelView: "list" | "detail" | "create";
  listScrollTop: number;
  wasOpen: boolean;
}

export interface EditorReturnAnchor {
  profileId: string;
  bookId: string;
  chapterId: string;
  contentRevision: number;
  textLength: number;
  scrollTop: number;
  viewMode: "continuous" | "paged";
  selectionStart: number | null;
  selectionEnd: number | null;
  selectionDirection: SelectionDirection;
}

interface StoredOrigin {
  profileId: string;
  href: string;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota */
  }
}

export function clearCodexHandoffs() {
  writeJson(EXPAND_KEY, null);
  writeJson(PANEL_RETURN_KEY, null);
  writeJson(EDITOR_ANCHOR_KEY, null);
  writeJson(ORIGIN_KEY, null);
}

export function saveCodexOrigin(profileId: string, href: string) {
  const payload: StoredOrigin = { profileId, href };
  writeJson(ORIGIN_KEY, payload);
}

export function readCodexOrigin(profileId: string | null): string | null {
  if (!profileId) return null;
  try {
    const raw = sessionStorage.getItem(ORIGIN_KEY);
    if (!raw) return null;
    if (raw.startsWith("/")) return null;
    const parsed = JSON.parse(raw) as Partial<StoredOrigin>;
    return parsed.profileId === profileId && typeof parsed.href === "string" ? parsed.href : null;
  } catch {
    return null;
  }
}

export function clearCodexOrigin() {
  writeJson(ORIGIN_KEY, null);
}

export function saveCodexExpandHandoff(handoff: CodexExpandHandoff) {
  writeJson(EXPAND_KEY, handoff);
}

export function consumeCodexExpandHandoff(
  profileId: string,
  projectKey: string,
  ownerKey: string | null,
): CodexExpandHandoff | null {
  const parsed = readJson<CodexExpandHandoff>(EXPAND_KEY);
  if (!parsed) return null;
  if (parsed.profileId !== profileId) {
    writeJson(EXPAND_KEY, null);
    return null;
  }
  const matchesProject = parsed.projectKey === projectKey
    || (ownerKey !== null && parsed.ownerKey === ownerKey);
  if (!matchesProject) return null;
  writeJson(EXPAND_KEY, null);
  return parsed;
}

export function saveCodexPanelReturn(state: CodexPanelReturnState) {
  writeJson(PANEL_RETURN_KEY, state);
}

export function peekCodexPanelReturn(profileId: string, projectKey: string): CodexPanelReturnState | null {
  const parsed = readJson<CodexPanelReturnState>(PANEL_RETURN_KEY);
  if (!parsed || parsed.profileId !== profileId || parsed.projectKey !== projectKey) return null;
  return parsed;
}

export function clearCodexPanelReturn() {
  writeJson(PANEL_RETURN_KEY, null);
}

export function saveEditorReturnAnchor(anchor: EditorReturnAnchor) {
  writeJson(EDITOR_ANCHOR_KEY, anchor);
}

export function peekEditorReturnAnchor(
  profileId: string | null | undefined,
  bookId: string,
  chapterId: string,
): EditorReturnAnchor | null {
  if (!profileId) return null;
  const parsed = readJson<EditorReturnAnchor>(EDITOR_ANCHOR_KEY);
  if (!parsed) return null;
  if (parsed.profileId !== profileId || parsed.bookId !== bookId || parsed.chapterId !== chapterId) {
    return null;
  }
  return parsed;
}

export function clearEditorReturnAnchor() {
  writeJson(EDITOR_ANCHOR_KEY, null);
}
