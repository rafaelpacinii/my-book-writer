import { CodexError } from "@/lib/codex/errors";
import { browserGetSheet, browserResolveScope } from "@/lib/codex/browser";
import { uuidV7 } from "@/utils/uuidV7";
import { countWords, extractPlainText, parseChapterText } from "@/utils/chapterContent";
import type { CodexScopeInput } from "@/types/codex";
import type {
  CodexDocument,
  CodexDocumentVersion,
  CodexDocumentVersionSummary,
  SaveCodexDocumentInput,
} from "@/types/codexDocument";

const STORAGE_KEY = "my_book_writer_codex_docs_v1";

interface DocStore {
  documents: CodexDocument[];
  versions: CodexDocumentVersion[];
  counters: Record<string, number>;
}

function readStore(): DocStore {
  if (typeof window === "undefined") return { documents: [], versions: [], counters: {} };
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { documents: [], versions: [], counters: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<DocStore>;
    return {
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      versions: Array.isArray(parsed.versions) ? parsed.versions : [],
      counters: parsed.counters && typeof parsed.counters === "object" ? parsed.counters : {},
    };
  } catch {
    throw new CodexError("storage", "Dados locais de documentos do Códice corrompidos.");
  }
}

function writeStore(store: DocStore): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
}

function wordsOf(contentJson: string): number {
  return countWords(parseChapterText(contentJson));
}

function needsAutoSnapshot(beforeJson: string, afterJson: string, seconds: number): boolean {
  if (beforeJson === afterJson) return false;
  if (seconds >= 180) return true;
  const oldWords = extractPlainText(parseChapterText(beforeJson)).split(/\s+/).filter(Boolean);
  const newWords = extractPlainText(parseChapterText(afterJson)).split(/\s+/).filter(Boolean);
  let prefix = 0;
  while (prefix < oldWords.length && prefix < newWords.length && oldWords[prefix] === newWords[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < oldWords.length - prefix &&
    suffix < newWords.length - prefix &&
    oldWords[oldWords.length - 1 - suffix] === newWords[newWords.length - 1 - suffix]
  ) suffix++;
  return Math.max(oldWords.length, newWords.length) - prefix - suffix >= 30;
}

function pushVersion(store: DocStore, doc: CodexDocument, description: string | null): CodexDocumentVersion {
  const next = (store.counters[doc.id] ?? 0) + 1;
  store.counters[doc.id] = next;
  const version: CodexDocumentVersion = {
    id: uuidV7(),
    document_id: doc.id,
    version_number: next,
    title: doc.title,
    content_json: doc.content_json,
    word_count: wordsOf(doc.content_json),
    description,
    created_at: new Date().toISOString(),
  };
  store.versions.push(version);
  return version;
}

export function browserGetOrCreateCodexDocument(
  scope: CodexScopeInput,
  entityId: string,
  fieldId: string,
): CodexDocument {
  const resolved = browserResolveScope(scope);
  const sheet = browserGetSheet(scope, entityId);
  const field = sheet.fields.find((item) => item.id === fieldId && !item.deleted_at);
  if (!field) throw new CodexError("not_found", "Campo narrativo não encontrado");
  if (field.field_type !== "document") {
    throw new CodexError("validation", "O campo selecionado não é um documento narrativo");
  }
  const store = readStore();
  const existing = store.documents.find((d) => d.field_id === fieldId && !d.deleted_at);
  if (existing) return existing;
  if (resolved.is_archived) {
    throw new CodexError("validation", "Este Códice está arquivado; seus dados continuam disponíveis para consulta");
  }
  const now = new Date().toISOString();
  const created: CodexDocument = {
    id: uuidV7(),
    field_id: fieldId,
    entity_id: entityId,
    title: field.label,
    content_json: JSON.stringify({ text: "" }),
    content_revision: 1,
    track_changes_enabled: true,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  store.documents.push(created);
  writeStore(store);
  return created;
}

export function browserSaveCodexDocument(
  scope: CodexScopeInput,
  documentId: string,
  input: SaveCodexDocumentInput,
): CodexDocument {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) {
    throw new CodexError("validation", "Este Códice está arquivado; seus dados continuam disponíveis para consulta");
  }
  const title = input.title.trim();
  if (!title || title.length > 160) {
    throw new CodexError("validation", "O nome deve conter entre 1 e 160 caracteres");
  }
  const store = readStore();
  const idx = store.documents.findIndex((d) => d.id === documentId && !d.deleted_at);
  if (idx === -1) throw new CodexError("not_found", "Documento narrativo não encontrado");
  const current = store.documents[idx];
  browserGetSheet(scope, current.entity_id);
  if (current.content_revision !== input.expected_revision) {
    throw new CodexError("validation", "Conflito de edição: o documento foi modificado por outra operação.");
  }
  const updated: CodexDocument = {
    ...current,
    title,
    content_json: input.content_json,
    content_revision: current.content_revision + 1,
    updated_at: new Date().toISOString(),
  };
  store.documents[idx] = updated;
  if (updated.track_changes_enabled) {
    const docVersions = store.versions
      .filter((v) => v.document_id === updated.id)
      .sort((a, b) => b.version_number - a.version_number);
    const latest = docVersions[0];
    const seconds = latest ? Math.max(0, (Date.now() - Date.parse(latest.created_at)) / 1000) : 9999;
    if (!latest || needsAutoSnapshot(latest.content_json, updated.content_json, seconds)) {
      pushVersion(store, updated, "Snapshot automático");
    }
  }
  writeStore(store);
  return updated;
}

export function browserCreateCodexDocumentVersion(
  scope: CodexScopeInput,
  documentId: string,
  description?: string | null,
): CodexDocumentVersion {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new CodexError("validation", "Este Códice está arquivado.");
  const store = readStore();
  const doc = store.documents.find((d) => d.id === documentId && !d.deleted_at);
  if (!doc) throw new CodexError("not_found", "Documento narrativo não encontrado");
  browserGetSheet(scope, doc.entity_id);
  const version = pushVersion(store, doc, description?.trim() || null);
  writeStore(store);
  return version;
}

export function browserListCodexDocumentVersions(
  scope: CodexScopeInput,
  documentId: string,
): CodexDocumentVersionSummary[] {
  const store = readStore();
  const doc = store.documents.find((d) => d.id === documentId && !d.deleted_at);
  if (!doc) throw new CodexError("not_found", "Documento narrativo não encontrado");
  browserGetSheet(scope, doc.entity_id);
  return store.versions
    .filter((v) => v.document_id === documentId)
    .sort((a, b) => b.version_number - a.version_number)
    .map(({ content_json: _, ...summary }) => summary);
}

export function browserGetCodexDocumentVersion(
  scope: CodexScopeInput,
  versionId: string,
): CodexDocumentVersion | null {
  const store = readStore();
  const version = store.versions.find((v) => v.id === versionId);
  if (!version) return null;
  const doc = store.documents.find((d) => d.id === version.document_id && !d.deleted_at);
  if (!doc) throw new CodexError("not_found", "Documento narrativo não encontrado");
  browserGetSheet(scope, doc.entity_id);
  return version;
}

export function browserRestoreCodexDocumentVersion(
  scope: CodexScopeInput,
  documentId: string,
  versionId: string,
  expectedRevision: number,
): CodexDocument {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new CodexError("validation", "Este Códice está arquivado.");
  const store = readStore();
  const idx = store.documents.findIndex((d) => d.id === documentId && !d.deleted_at);
  if (idx === -1) throw new CodexError("not_found", "Documento narrativo não encontrado");
  const current = store.documents[idx];
  browserGetSheet(scope, current.entity_id);
  const version = store.versions.find((v) => v.id === versionId);
  if (!version) throw new CodexError("not_found", "Versão não encontrada");
  if (version.document_id !== documentId) {
    throw new CodexError("validation", "A versão não pertence ao documento selecionado");
  }
  if (current.content_revision !== expectedRevision) {
    throw new CodexError("validation", "O documento mudou desde que o histórico foi aberto. Atualize antes de restaurar.");
  }
  const updated: CodexDocument = {
    ...current,
    content_json: version.content_json,
    content_revision: current.content_revision + 1,
    updated_at: new Date().toISOString(),
  };
  store.documents[idx] = updated;
  pushVersion(store, current, `Antes de restaurar versão #${version.version_number}`);
  writeStore(store);
  return updated;
}

export function browserDeleteCodexDocumentVersion(scope: CodexScopeInput, versionId: string): boolean {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new CodexError("validation", "Este Códice está arquivado.");
  const store = readStore();
  const idx = store.versions.findIndex((v) => v.id === versionId);
  if (idx === -1) return false;
  const doc = store.documents.find((d) => d.id === store.versions[idx].document_id && !d.deleted_at);
  if (!doc) throw new CodexError("not_found", "Documento narrativo não encontrado");
  browserGetSheet(scope, doc.entity_id);
  store.versions.splice(idx, 1);
  writeStore(store);
  return true;
}

export function browserSetCodexDocumentTrackChanges(
  scope: CodexScopeInput,
  documentId: string,
  enabled: boolean,
): CodexDocument {
  const resolved = browserResolveScope(scope);
  if (resolved.is_archived) throw new CodexError("validation", "Este Códice está arquivado.");
  const store = readStore();
  const idx = store.documents.findIndex((d) => d.id === documentId && !d.deleted_at);
  if (idx === -1) throw new CodexError("not_found", "Documento narrativo não encontrado");
  const current = store.documents[idx];
  browserGetSheet(scope, current.entity_id);
  const updated: CodexDocument = {
    ...current,
    track_changes_enabled: enabled,
    updated_at: new Date().toISOString(),
  };
  store.documents[idx] = updated;
  if (enabled) {
    const latest = store.versions
      .filter((v) => v.document_id === documentId)
      .sort((a, b) => b.version_number - a.version_number)[0];
    if (!latest || latest.content_json !== updated.content_json) {
      pushVersion(store, updated, "Início do rastreamento");
    }
  }
  writeStore(store);
  return updated;
}
