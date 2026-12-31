import { callCodex } from "@/lib/api/codex";
import * as browser from "@/lib/codex/drafts";
import type { CodexScopeInput } from "@/types/codex";
import type {
  CodexSheetDraft,
  CompleteCodexDraftResult,
  SaveCodexDraftInput,
} from "@/types/codexDraft";

export const listCodexDrafts = (scope: CodexScopeInput) =>
  callCodex<CodexSheetDraft[]>(
    "list_codex_drafts",
    { scope },
    () => browser.browserListCodexDrafts(scope),
  );

export const getCodexDraft = (scope: CodexScopeInput, draftId: string) =>
  callCodex<CodexSheetDraft | null>(
    "get_codex_draft",
    { scope, draftId },
    () => browser.browserGetCodexDraft(scope, draftId),
  );

export const saveCodexDraft = (input: SaveCodexDraftInput) =>
  callCodex<CodexSheetDraft>(
    "save_codex_draft",
    { input },
    () => browser.browserSaveCodexDraft(input),
    true,
  );

export const discardCodexDraft = (scope: CodexScopeInput, draftId: string) =>
  callCodex<boolean>(
    "discard_codex_draft",
    { scope, draftId },
    () => browser.browserDiscardCodexDraft(scope, draftId),
    true,
  );

export const completeCodexDraft = (scope: CodexScopeInput, draftId: string) =>
  callCodex<CompleteCodexDraftResult>(
    "complete_codex_draft",
    { scope, draftId },
    () => browser.browserCompleteCodexDraft(scope, draftId),
    true,
  );
