-- Documentos narrativos do Códice (Dia 8) e histórico de versões (Dia 9).
CREATE TABLE codex_documents (
    id TEXT PRIMARY KEY NOT NULL,
    field_id TEXT NOT NULL UNIQUE REFERENCES codex_fields(id) ON DELETE RESTRICT,
    entity_id TEXT NOT NULL REFERENCES codex_entities(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
    content_json TEXT NOT NULL DEFAULT '{"type":"doc","content":[]}' CHECK (json_valid(content_json)),
    content_revision INTEGER NOT NULL DEFAULT 1 CHECK (content_revision >= 1),
    track_changes_enabled INTEGER NOT NULL DEFAULT 1 CHECK (track_changes_enabled IN (0, 1)),
    next_version_number INTEGER NOT NULL DEFAULT 1 CHECK (next_version_number >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
);
CREATE INDEX idx_codex_documents_entity ON codex_documents(entity_id) WHERE deleted_at IS NULL;

CREATE TABLE codex_document_versions (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES codex_documents(id) ON DELETE RESTRICT,
    version_number INTEGER NOT NULL CHECK (version_number >= 1),
    title TEXT NOT NULL,
    content_json TEXT NOT NULL CHECK (json_valid(content_json)),
    word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
    description TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (document_id, version_number)
);
CREATE INDEX idx_codex_doc_versions_doc ON codex_document_versions(document_id, version_number DESC);
