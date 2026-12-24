-- Fase 4 (Dias 10–12): metadados de trama, vínculos Capítulo ↔ Códice,
-- metas de escrita (livro + diárias) e Linha do Tempo do Universo/Livro.

CREATE TABLE chapter_plot_metadata (
    chapter_id TEXT PRIMARY KEY NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    plot_status TEXT NOT NULL DEFAULT 'draft' CHECK (plot_status IN ('idea', 'draft', 'revised', 'final')),
    plot_act TEXT NOT NULL DEFAULT 'Ato 1' CHECK (length(trim(plot_act)) BETWEEN 1 AND 80),
    synopsis TEXT NOT NULL DEFAULT '',
    pov_entity_id TEXT REFERENCES codex_entities(id) ON DELETE SET NULL,
    location_entity_id TEXT REFERENCES codex_entities(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE chapter_codex_links (
    chapter_id TEXT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    entity_id TEXT NOT NULL REFERENCES codex_entities(id) ON DELETE CASCADE,
    link_role TEXT NOT NULL DEFAULT 'appearance' CHECK (link_role IN ('pov', 'appearance', 'location')),
    created_at TEXT NOT NULL,
    PRIMARY KEY (chapter_id, entity_id, link_role)
);
CREATE INDEX idx_chapter_codex_links_entity ON chapter_codex_links(entity_id);
CREATE INDEX idx_chapter_codex_links_chapter ON chapter_codex_links(chapter_id);

CREATE TABLE writing_goals (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
    daily_word_goal INTEGER NOT NULL DEFAULT 0 CHECK (daily_word_goal >= 0),
    book_word_goal INTEGER NOT NULL DEFAULT 0 CHECK (book_word_goal >= 0),
    updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX idx_writing_goals_profile_daily ON writing_goals(profile_id) WHERE book_id IS NULL;
CREATE UNIQUE INDEX idx_writing_goals_book ON writing_goals(profile_id, book_id) WHERE book_id IS NOT NULL;

CREATE TABLE writing_daily_logs (
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    log_date TEXT NOT NULL,
    words_written INTEGER NOT NULL DEFAULT 0 CHECK (words_written >= 0),
    updated_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, log_date)
);

CREATE TABLE timeline_events (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT REFERENCES books(id) ON DELETE RESTRICT,
    universe_id TEXT REFERENCES universes(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
    era_label TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    event_order INTEGER NOT NULL CHECK (event_order >= 0),
    chapter_id TEXT REFERENCES chapters(id) ON DELETE SET NULL,
    entity_ids_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(entity_ids_json) AND json_type(entity_ids_json) = 'array'),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    CHECK ((book_id IS NOT NULL) != (universe_id IS NOT NULL))
);
CREATE INDEX idx_timeline_events_book ON timeline_events(book_id, event_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_timeline_events_universe ON timeline_events(universe_id, event_order) WHERE deleted_at IS NULL;
