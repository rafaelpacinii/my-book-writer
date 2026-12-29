import type { CodexEntity, CodexKind, CodexScope, CodexScopeInput } from "./codex";

export type CodexProjectKind = "book" | "series" | "universe";
export type CodexCoverageKind = "chapter" | "book" | "series" | "universe";
export type CodexMatchTier = "chapter" | "coverage" | "rest_of_owner";
export type CodexPanelDensity = "compact" | "editorial";
export type CodexResumeChapterStatus = "valid" | "missing_chapter" | "no_chapters";

export interface CodexProjectRef {
  kind: CodexProjectKind;
  id: string;
  name: string;
  is_archived: boolean;
}

export interface CodexCoverageRef {
  kind: CodexCoverageKind;
  id: string;
  label: string;
}

export interface CodexActiveChapter {
  id: string;
  title: string;
  position: number;
}

export interface CodexContextTreeNode {
  kind: CodexProjectKind;
  id: string;
  name: string;
  entity_count: number;
  series_volume: number | null;
  is_archived: boolean;
  children: CodexContextTreeNode[];
}

export interface CodexContextTree {
  opened_project: CodexProjectRef;
  owner: CodexScope;
  owner_label: string;
  default_coverage: CodexCoverageRef;
  active_chapter: CodexActiveChapter | null;
  root: CodexContextTreeNode;
}

export interface ContextualCodexQueryInput {
  scope: CodexScopeInput;
  coverage_kind?: CodexProjectKind | null;
  coverage_id?: string | null;
  chapter_id?: string | null;
  query?: string | null;
  entity_type_id?: string | null;
  kind?: CodexKind | null;
  entity_ids?: string[] | null;
  favorites_only?: boolean | null;
  status?: string | null;
  limit?: number | null;
  offset?: number | null;
}

export interface ContextualCodexEntity {
  entity: CodexEntity;
  entity_type_name: string | null;
  entity_type_icon: string | null;
  match_tier: CodexMatchTier;
  in_active_chapter: boolean;
  in_coverage: boolean;
  explicit_book_ids: string[];
  explicit_series_ids: string[];
  narrative_book_ids: string[];
  context_labels: string[];
  last_viewed_at: string | null;
  searchable_fields_preview: string;
}

export interface ContextualCodexResult {
  owner: CodexScope;
  coverage_kind: CodexProjectKind;
  coverage_id: string;
  total_count: number;
  items: ContextualCodexEntity[];
}

export interface CodexEntityWorkLinks {
  entity_id: string;
  explicit_book_ids: string[];
  explicit_series_ids: string[];
  narrative_book_ids: string[];
  origin_book_id: string | null;
  origin_series_id: string | null;
}

export interface SetCodexWorkLinksInput {
  book_ids: string[];
  series_ids: string[];
}

export interface CodexEntityView {
  profile_id: string;
  entity_id: string;
  last_viewed_at: string;
  view_count: number;
  last_project_kind: CodexProjectKind | null;
  last_project_id: string | null;
}

export interface RecordWritingResumeInput {
  profile_id: string;
  book_id: string;
  chapter_id?: string | null;
  scroll_offset?: number | null;
  selection_start?: number | null;
  selection_end?: number | null;
  selection_direction?: "forward" | "backward" | "none" | null;
  view_mode?: "continuous" | "paged" | null;
}

export interface BookWritingResume {
  profile_id: string;
  book_id: string;
  chapter_id: string | null;
  scroll_offset: number;
  selection_start: number | null;
  selection_end: number | null;
  selection_direction: "forward" | "backward" | "none" | null;
  view_mode: "continuous" | "paged";
  last_opened_at: string;
  updated_at: string;
}

export interface BookWritingResumeStatus {
  resume: BookWritingResume | null;
  book_id: string;
  book_title: string;
  book_updated_at: string;
  book_word_count: number;
  chapter_id: string | null;
  chapter_title: string | null;
  chapter_status: CodexResumeChapterStatus;
  fallback_chapter_id: string | null;
}

export interface QuickCreateCodexEntityInput {
  scope: CodexScopeInput;
  name: string;
  kind: CodexKind;
  entity_type_id?: string | null;
  summary?: string | null;
  template_id?: string | null;
  associate_book_id?: string | null;
  associate_series_id?: string | null;
  link_chapter_id?: string | null;
  client_request_id?: string | null;
}

export interface CodexPanelPreferences {
  profile_id: string;
  is_open_by_default: boolean;
  panel_width: number;
  density: CodexPanelDensity;
  shortcut: string;
  secondary_fields_by_type: Record<string, string[]>;
  updated_at: string;
}

export interface SaveCodexPanelPreferencesInput {
  profile_id: string;
  is_open_by_default?: boolean | null;
  panel_width?: number | null;
  density?: CodexPanelDensity | null;
  shortcut?: string | null;
  secondary_fields_by_type?: Record<string, string[]> | null;
}
