import { invoke } from "@tauri-apps/api/core";
import { publishDataChange, type DataChange } from "@/lib/data/changes";
import * as browser from "@/lib/worldbuilding/browser";
import type { CodexScopeInput } from "@/types/codex";
import type {
  ChapterPlotMetadata,
  CreateTimelineEventInput,
  EntityAppearance,
  TimelineEvent,
  UpdateChapterPlotInput,
  UpdateTimelineEventInput,
  UpdateWritingGoalsInput,
  WritingGoalsSummary,
} from "@/types/worldbuilding";

function isTauri(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

async function callWorld<T>(
  command: string,
  args: Record<string, unknown>,
  fallback: () => T,
  notify?: DataChange[],
): Promise<T> {
  const result = isTauri() ? await invoke<T>(command, args) : fallback();
  notify?.forEach((change) => publishDataChange(change));
  return result;
}

export const listBookPlotMetadata = (bookId: string) =>
  callWorld<ChapterPlotMetadata[]>(
    "list_book_plot_metadata",
    { bookId },
    () => browser.browserListBookPlotMetadata(bookId),
  );

export const updateChapterPlotMetadata = (chapterId: string, input: UpdateChapterPlotInput) =>
  callWorld<ChapterPlotMetadata>(
    "update_chapter_plot_metadata",
    { chapterId, input },
    () => browser.browserUpdateChapterPlotMetadata(chapterId, input),
    ["books", "codex"],
  );

export const listEntityAppearances = (scope: CodexScopeInput, entityId: string) =>
  callWorld<EntityAppearance[]>(
    "list_entity_appearances",
    { scope, entityId },
    () => browser.browserListEntityAppearances(scope, entityId),
  );

export const getWritingGoalsSummary = (profileId: string, bookId?: string | null) =>
  callWorld<WritingGoalsSummary>(
    "get_writing_goals_summary",
    { profileId, bookId: bookId ?? null },
    () => browser.browserGetWritingGoalsSummary(profileId, bookId),
  );

export const updateWritingGoals = (input: UpdateWritingGoalsInput) =>
  callWorld<WritingGoalsSummary>(
    "update_writing_goals",
    { input },
    () => browser.browserUpdateWritingGoals(input),
    ["books", "profile"],
  );

export const listTimelineEvents = (scope: CodexScopeInput) =>
  callWorld<TimelineEvent[]>(
    "list_timeline_events",
    { scope },
    () => browser.browserListTimelineEvents(scope),
  );

export const createTimelineEvent = (scope: CodexScopeInput, input: CreateTimelineEventInput) =>
  callWorld<TimelineEvent>(
    "create_timeline_event",
    { scope, input },
    () => browser.browserCreateTimelineEvent(scope, input),
    ["codex"],
  );

export const updateTimelineEvent = (
  scope: CodexScopeInput,
  eventId: string,
  input: UpdateTimelineEventInput,
) =>
  callWorld<TimelineEvent>(
    "update_timeline_event",
    { scope, eventId, input },
    () => browser.browserUpdateTimelineEvent(scope, eventId, input),
    ["codex"],
  );

export const reorderTimelineEvents = (scope: CodexScopeInput, orderedIds: string[]) =>
  callWorld<TimelineEvent[]>(
    "reorder_timeline_events",
    { scope, orderedIds },
    () => browser.browserReorderTimelineEvents(scope, orderedIds),
    ["codex"],
  );

export const deleteTimelineEvent = (scope: CodexScopeInput, eventId: string) =>
  callWorld<boolean>(
    "delete_timeline_event",
    { scope, eventId },
    () => browser.browserDeleteTimelineEvent(scope, eventId),
    ["codex"],
  );
