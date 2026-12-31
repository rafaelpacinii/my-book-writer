-- Fase 14 (C04): Rascunhos persistentes de criação completa de fichas do Códice.
-- Isolados por perfil e escopo efetivo (exatamente um entre livro, série e universo).
-- Não aparecem em codex_entities nem em aparições até conclusão idempotente.
CREATE TABLE IF NOT EXISTS codex_sheet_drafts (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
    series_id TEXT REFERENCES book_series(id) ON DELETE CASCADE,
    universe_id TEXT REFERENCES universes(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('character', 'location', 'lore')),
    entity_type_id TEXT REFERENCES codex_entity_types(id) ON DELETE SET NULL,
    template_id TEXT REFERENCES codex_templates(id) ON DELETE SET NULL,
    template_snapshot_json TEXT NOT NULL DEFAULT '[]',
    payload_json TEXT NOT NULL DEFAULT '{}',
    step_key TEXT NOT NULL DEFAULT 'template',
    completed_entity_id TEXT REFERENCES codex_entities(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (
        (CASE WHEN book_id IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN series_id IS NOT NULL THEN 1 ELSE 0 END) +
        (CASE WHEN universe_id IS NOT NULL THEN 1 ELSE 0 END) = 1
    )
);

CREATE INDEX IF NOT EXISTS idx_codex_sheet_drafts_owner
    ON codex_sheet_drafts(profile_id, book_id, series_id, universe_id, completed_entity_id, updated_at);
