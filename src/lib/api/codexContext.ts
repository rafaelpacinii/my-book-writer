import { callCodex } from "@/lib/api/codex";
import * as browser from "@/lib/codex/browserContext";
import type {
  BookWritingResume,
  BookWritingResumeStatus,
  CodexContextTree,
  CodexEntityView,
  CodexEntityWorkLinks,
  CodexPanelPreferences,
  CodexScopeInput,
  CodexSheet,
  ContextualCodexQueryInput,
  ContextualCodexResult,
  QuickCreateCodexEntityInput,
  RecordWritingResumeInput,
  SaveCodexPanelPreferencesInput,
  SetCodexWorkLinksInput,
} from "@/types/codex";

export const resolveCodexContextTree = (scope: CodexScopeInput, chapterId?: string | null) =>
  callCodex<CodexContextTree>(
    "resolve_codex_context_tree",
    { scope, chapterId: chapterId ?? null },
    () => browser.browserResolveContextTree(scope, chapterId),
  );

export const listContextualCodexEntities = (input: ContextualCodexQueryInput) =>
  callCodex<ContextualCodexResult>(
    "list_contextual_codex_entities",
    { input },
    () => browser.browserListContextualEntities(input),
  );

export const listCodexEntityWorkLinks = (scope: CodexScopeInput, entityId: string) =>
  callCodex<CodexEntityWorkLinks>(
    "list_codex_entity_work_links",
    { scope, entityId },
    () => browser.browserListEntityWorkLinks(scope, entityId),
  );

export const setCodexEntityWorkLinks = (scope: CodexScopeInput, entityId: string, input: SetCodexWorkLinksInput) =>
  callCodex<CodexEntityWorkLinks>(
    "set_codex_entity_work_links",
    { scope, entityId, input },
    () => browser.browserSetEntityWorkLinks(scope, entityId, input),
    true,
  );

export const recordCodexEntityView = (scope: CodexScopeInput, entityId: string) =>
  callCodex<CodexEntityView | null>(
    "record_codex_entity_view",
    { scope, entityId },
    () => browser.browserRecordEntityView(scope, entityId),
    true,
  );

export const listRecentCodexViews = (scope: CodexScopeInput, limit?: number | null) =>
  callCodex<CodexEntityView[]>(
    "list_recent_codex_views",
    { scope, limit: limit ?? null },
    () => browser.browserListRecentViews(scope, limit),
  );

export const quickCreateCodexEntity = (input: QuickCreateCodexEntityInput) =>
  callCodex<CodexSheet>(
    "quick_create_codex_entity",
    { input },
    () => browser.browserQuickCreateEntity(input),
    true,
  );

export const recordBookWritingResume = (input: RecordWritingResumeInput) =>
  callCodex<BookWritingResume>(
    "record_book_writing_resume",
    { input },
    () => browser.browserRecordWritingResume(input),
  );

export const getBookWritingResume = (profileId: string, bookId: string) =>
  callCodex<BookWritingResumeStatus | null>(
    "get_book_writing_resume",
    { profileId, bookId },
    () => browser.browserGetBookWritingResume(profileId, bookId),
  );

export const getLatestWritingResume = (profileId: string) =>
  callCodex<BookWritingResumeStatus | null>(
    "get_latest_writing_resume",
    { profileId },
    () => browser.browserGetLatestWritingResume(profileId),
  );

export const getCodexPanelPreferences = (profileId: string) =>
  callCodex<CodexPanelPreferences>(
    "get_codex_panel_preferences",
    { profileId },
    () => browser.browserGetPanelPreferences(profileId),
  );

export const saveCodexPanelPreferences = (input: SaveCodexPanelPreferencesInput) =>
  callCodex<CodexPanelPreferences>(
    "save_codex_panel_preferences",
    { input },
    () => browser.browserSavePanelPreferences(input),
    true,
  );
