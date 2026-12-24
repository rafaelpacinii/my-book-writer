import { callCodex } from "@/lib/api/codex";
import * as browser from "@/lib/codex/browserDocuments";
import type { CodexScopeInput } from "@/types/codex";
import type {
  CodexDocument,
  CodexDocumentVersion,
  CodexDocumentVersionSummary,
  SaveCodexDocumentInput,
} from "@/types/codexDocument";

export const getOrCreateCodexDocument = (
  scope: CodexScopeInput,
  entityId: string,
  fieldId: string,
) =>
  callCodex<CodexDocument>(
    "get_or_create_codex_document",
    { scope, entityId, fieldId },
    () => browser.browserGetOrCreateCodexDocument(scope, entityId, fieldId),
  );

export const saveCodexDocument = (
  scope: CodexScopeInput,
  documentId: string,
  input: SaveCodexDocumentInput,
) =>
  callCodex<CodexDocument>(
    "save_codex_document",
    { scope, documentId, input },
    () => browser.browserSaveCodexDocument(scope, documentId, input),
    true,
  );

export const createCodexDocumentVersion = (
  scope: CodexScopeInput,
  documentId: string,
  description?: string | null,
) =>
  callCodex<CodexDocumentVersion>(
    "create_codex_document_version",
    { scope, documentId, description: description ?? null },
    () => browser.browserCreateCodexDocumentVersion(scope, documentId, description),
    true,
  );

export const listCodexDocumentVersions = (scope: CodexScopeInput, documentId: string) =>
  callCodex<CodexDocumentVersionSummary[]>(
    "list_codex_document_versions",
    { scope, documentId },
    () => browser.browserListCodexDocumentVersions(scope, documentId),
  );

export const getCodexDocumentVersion = (scope: CodexScopeInput, versionId: string) =>
  callCodex<CodexDocumentVersion | null>(
    "get_codex_document_version",
    { scope, versionId },
    () => browser.browserGetCodexDocumentVersion(scope, versionId),
  );

export const restoreCodexDocumentVersion = (
  scope: CodexScopeInput,
  documentId: string,
  versionId: string,
  expectedRevision: number,
) =>
  callCodex<CodexDocument>(
    "restore_codex_document_version",
    { scope, documentId, versionId, expectedRevision },
    () => browser.browserRestoreCodexDocumentVersion(scope, documentId, versionId, expectedRevision),
    true,
  );

export const deleteCodexDocumentVersion = (scope: CodexScopeInput, versionId: string) =>
  callCodex<boolean>(
    "delete_codex_document_version",
    { scope, versionId },
    () => browser.browserDeleteCodexDocumentVersion(scope, versionId),
    true,
  );

export const setCodexDocumentTrackChanges = (
  scope: CodexScopeInput,
  documentId: string,
  enabled: boolean,
) =>
  callCodex<CodexDocument>(
    "set_codex_document_track_changes",
    { scope, documentId, enabled },
    () => browser.browserSetCodexDocumentTrackChanges(scope, documentId, enabled),
    true,
  );
