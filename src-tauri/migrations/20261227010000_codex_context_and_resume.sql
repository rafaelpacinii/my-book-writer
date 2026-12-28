-- Fase 13.1 (C03 v3): associações explícitas ficha <-> obra, histórico de
-- consultas, retomada de escrita e preferências do painel contextual.
-- Migração estritamente aditiva; nenhuma migração anterior é alterada.

CREATE TABLE codex_entity_work_links (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    entity_id TEXT NOT NULL REFERENCES codex_entities(id) ON DELETE CASCADE,
    book_id TEXT REFERENCES books(id) ON DELETE CASCADE,
    series_id TEXT REFERENCES book_series(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    CHECK ((book_id IS NOT NULL) + (series_id IS NOT NULL) = 1)
);

CREATE UNIQUE INDEX idx_codex_work_links_entity_book
    ON codex_entity_work_links(entity_id, book_id) WHERE book_id IS NOT NULL;
CREATE UNIQUE INDEX idx_codex_work_links_entity_series
    ON codex_entity_work_links(entity_id, series_id) WHERE series_id IS NOT NULL;
CREATE INDEX idx_codex_work_links_profile_book
    ON codex_entity_work_links(profile_id, book_id) WHERE book_id IS NOT NULL;
CREATE INDEX idx_codex_work_links_profile_series
    ON codex_entity_work_links(profile_id, series_id) WHERE series_id IS NOT NULL;
CREATE INDEX idx_codex_work_links_entity
    ON codex_entity_work_links(entity_id);

CREATE TRIGGER codex_work_links_profile_INSERT BEFORE INSERT ON codex_entity_work_links BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM codex_entities WHERE id = NEW.entity_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Vínculo de obra fora do perfil') END;
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id = NEW.book_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Livro fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id = NEW.series_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Série fora do perfil') END;
END;

CREATE TRIGGER codex_work_links_profile_UPDATE BEFORE UPDATE OF profile_id, entity_id, book_id, series_id ON codex_entity_work_links BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM codex_entities WHERE id = NEW.entity_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Vínculo de obra fora do perfil') END;
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id = NEW.book_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Livro fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id = NEW.series_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Série fora do perfil') END;
END;

CREATE TABLE codex_entity_views (
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    entity_id TEXT NOT NULL REFERENCES codex_entities(id) ON DELETE CASCADE,
    last_viewed_at TEXT NOT NULL,
    view_count INTEGER NOT NULL DEFAULT 1 CHECK (view_count >= 1),
    last_project_kind TEXT CHECK (last_project_kind IS NULL OR last_project_kind IN ('book', 'series', 'universe')),
    last_project_id TEXT,
    PRIMARY KEY (profile_id, entity_id)
);

CREATE INDEX idx_codex_entity_views_recent
    ON codex_entity_views(profile_id, last_viewed_at DESC);

CREATE TRIGGER codex_entity_views_profile_INSERT BEFORE INSERT ON codex_entity_views BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM codex_entities WHERE id = NEW.entity_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Consulta de ficha fora do perfil') END;
END;

CREATE TRIGGER codex_entity_views_profile_UPDATE BEFORE UPDATE OF profile_id, entity_id ON codex_entity_views BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM codex_entities WHERE id = NEW.entity_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Consulta de ficha fora do perfil') END;
END;

CREATE TABLE book_writing_resume (
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    chapter_id TEXT REFERENCES chapters(id) ON DELETE SET NULL,
    scroll_offset INTEGER NOT NULL DEFAULT 0 CHECK (scroll_offset >= 0),
    selection_start INTEGER CHECK (selection_start IS NULL OR selection_start >= 0),
    selection_end INTEGER CHECK (selection_end IS NULL OR selection_end >= 0),
    selection_direction TEXT CHECK (selection_direction IS NULL OR selection_direction IN ('forward', 'backward', 'none')),
    view_mode TEXT NOT NULL DEFAULT 'continuous' CHECK (view_mode IN ('continuous', 'paged')),
    last_opened_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (profile_id, book_id)
);

CREATE INDEX idx_book_writing_resume_recent
    ON book_writing_resume(profile_id, last_opened_at DESC);

CREATE TRIGGER book_writing_resume_profile_INSERT BEFORE INSERT ON book_writing_resume BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM books WHERE id = NEW.book_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Retomada de escrita fora do perfil') END;
    SELECT CASE WHEN NEW.chapter_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM chapters WHERE id = NEW.chapter_id AND book_id = NEW.book_id
    ) THEN RAISE(ABORT, 'Capítulo não pertence ao livro') END;
END;

CREATE TRIGGER book_writing_resume_profile_UPDATE BEFORE UPDATE OF profile_id, book_id, chapter_id ON book_writing_resume BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM books WHERE id = NEW.book_id AND profile_id = NEW.profile_id
    ) THEN RAISE(ABORT, 'Retomada de escrita fora do perfil') END;
    SELECT CASE WHEN NEW.chapter_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM chapters WHERE id = NEW.chapter_id AND book_id = NEW.book_id
    ) THEN RAISE(ABORT, 'Capítulo não pertence ao livro') END;
END;

CREATE TABLE codex_panel_preferences (
    profile_id TEXT PRIMARY KEY NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    is_open_by_default INTEGER NOT NULL DEFAULT 0 CHECK (is_open_by_default IN (0, 1)),
    panel_width INTEGER NOT NULL DEFAULT 340 CHECK (panel_width BETWEEN 320 AND 384),
    density TEXT NOT NULL DEFAULT 'compact' CHECK (density IN ('compact', 'editorial')),
    shortcut TEXT NOT NULL DEFAULT 'Mod+Shift+K' CHECK (length(trim(shortcut)) BETWEEN 1 AND 64),
    secondary_fields_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(secondary_fields_json) AND json_type(secondary_fields_json) = 'object'),
    updated_at TEXT NOT NULL
);

CREATE INDEX idx_codex_categories_entity_active
    ON codex_categories(entity_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_fields_category_active
    ON codex_fields(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_chapter_plot_metadata_pov
    ON chapter_plot_metadata(pov_entity_id) WHERE pov_entity_id IS NOT NULL;
CREATE INDEX idx_chapter_plot_metadata_loc
    ON chapter_plot_metadata(location_entity_id) WHERE location_entity_id IS NOT NULL;
CREATE INDEX idx_timeline_events_chapter
    ON timeline_events(chapter_id) WHERE chapter_id IS NOT NULL AND deleted_at IS NULL;

CREATE TEMP TABLE codex_ctx_integrity (violations INTEGER CHECK(violations = 0));
INSERT INTO codex_ctx_integrity SELECT count(*) FROM pragma_foreign_key_check;
DROP TABLE codex_ctx_integrity;
