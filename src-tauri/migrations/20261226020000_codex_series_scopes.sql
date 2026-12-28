-- C03 v2. SQLx executa a migração inteira na mesma transação.
PRAGMA defer_foreign_keys = ON;
DROP TRIGGER codex_promote_book;
-- O DROP dispara CASCADE e SET NULL mesmo com validação adiada.
CREATE TEMP TABLE saved_links AS SELECT * FROM chapter_codex_links;
CREATE TEMP TABLE saved_plot AS SELECT * FROM chapter_plot_metadata;
CREATE TABLE codex_entities_v2 (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT REFERENCES books(id) ON DELETE RESTRICT,
    universe_id TEXT REFERENCES universes(id) ON DELETE RESTRICT,
    kind TEXT NOT NULL CHECK (kind IN ('character', 'location', 'lore')),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
    summary TEXT,
    role TEXT,
    status TEXT,
    archetype TEXT,
    tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json) AND json_type(tags_json) = 'array'),
    position INTEGER NOT NULL CHECK (position >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT,
    entity_type_id TEXT REFERENCES codex_entity_types(id) ON DELETE RESTRICT,
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
    series_id TEXT REFERENCES book_series(id) ON DELETE RESTRICT,
    origin_book_id TEXT REFERENCES books(id) ON DELETE RESTRICT,
    origin_series_id TEXT REFERENCES book_series(id) ON DELETE RESTRICT,
    CHECK ((book_id IS NOT NULL) + (series_id IS NOT NULL) + (universe_id IS NOT NULL) = 1)
);
INSERT INTO codex_entities_v2 SELECT *, NULL, book_id, NULL FROM codex_entities;
DROP TABLE codex_entities;
ALTER TABLE codex_entities_v2 RENAME TO codex_entities;
CREATE INDEX idx_codex_entities_book ON codex_entities(book_id, kind, position) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_entities_universe ON codex_entities(universe_id, kind, position) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_entities_profile ON codex_entities(profile_id);
CREATE INDEX idx_codex_entities_series ON codex_entities(series_id, position) WHERE deleted_at IS NULL;
CREATE TRIGGER codex_entities_profile_INSERT BEFORE INSERT ON codex_entities BEGIN
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.universe_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM universes WHERE id=NEW.universe_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.origin_book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.origin_series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
END;
CREATE TRIGGER codex_entities_profile_UPDATE BEFORE UPDATE OF profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id ON codex_entities BEGIN
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.universe_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM universes WHERE id=NEW.universe_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.origin_book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.origin_series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
END;
CREATE TABLE timeline_events_v2 (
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
    series_id TEXT REFERENCES book_series(id) ON DELETE RESTRICT,
    origin_book_id TEXT REFERENCES books(id) ON DELETE RESTRICT,
    origin_series_id TEXT REFERENCES book_series(id) ON DELETE RESTRICT,
    CHECK ((book_id IS NOT NULL) + (series_id IS NOT NULL) + (universe_id IS NOT NULL) = 1)
);
INSERT INTO timeline_events_v2 SELECT *, NULL, book_id, NULL FROM timeline_events;
DROP TABLE timeline_events;
ALTER TABLE timeline_events_v2 RENAME TO timeline_events;
CREATE INDEX idx_timeline_events_book ON timeline_events(book_id, event_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_timeline_events_universe ON timeline_events(universe_id, event_order) WHERE deleted_at IS NULL;
CREATE INDEX idx_timeline_events_series ON timeline_events(series_id, event_order) WHERE deleted_at IS NULL;
CREATE TRIGGER timeline_events_profile_INSERT BEFORE INSERT ON timeline_events BEGIN
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.universe_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM universes WHERE id=NEW.universe_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.origin_book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.origin_series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
END;
CREATE TRIGGER timeline_events_profile_UPDATE BEFORE UPDATE OF profile_id, book_id, universe_id, series_id, origin_book_id, origin_series_id ON timeline_events BEGIN
    SELECT CASE WHEN NEW.book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.universe_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM universes WHERE id=NEW.universe_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_book_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM books WHERE id=NEW.origin_book_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
    SELECT CASE WHEN NEW.origin_series_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM book_series WHERE id=NEW.origin_series_id AND profile_id=NEW.profile_id
    ) THEN RAISE(ABORT, 'Códice fora do perfil') END;
END;
CREATE INDEX idx_codex_entities_type
    ON codex_entities(profile_id, entity_type_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_entities_favorite
    ON codex_entities(profile_id, is_favorite) WHERE deleted_at IS NULL AND is_favorite = 1;

INSERT OR REPLACE INTO chapter_codex_links SELECT * FROM saved_links;
INSERT OR REPLACE INTO chapter_plot_metadata SELECT * FROM saved_plot;
DROP TABLE saved_links;
DROP TABLE saved_plot;

CREATE VIEW codex_book_owners AS
SELECT b.id, b.profile_id, b.series_volume, s.id AS source_series,
       COALESCE(u.id, su.id) AS universe_id,
       CASE WHEN u.id IS NULL AND su.id IS NULL THEN s.id END AS series_id
FROM books b
LEFT JOIN book_series s ON s.id=b.series_id AND s.profile_id=b.profile_id AND s.deleted_at IS NULL
LEFT JOIN universes u ON u.id=b.universe_id AND u.profile_id=b.profile_id AND u.deleted_at IS NULL
LEFT JOIN universes su ON su.id=s.universe_id AND su.profile_id=b.profile_id AND su.deleted_at IS NULL
WHERE b.deleted_at IS NULL;

-- Anexa os blocos de eventos em ordem de volume sem fundir homônimos.
CREATE TEMP TABLE event_moves AS
SELECT e.id, o.series_id, o.universe_id, o.source_series,
       COALESCE((SELECT MAX(event_order) FROM timeline_events dest
          WHERE dest.profile_id=e.profile_id AND dest.deleted_at IS NULL
          AND (dest.universe_id=o.universe_id OR dest.series_id=o.series_id)), -1)
       + ROW_NUMBER() OVER (PARTITION BY o.series_id, o.universe_id
           ORDER BY e.deleted_at IS NOT NULL, o.series_volume, o.id, e.event_order, e.id) AS seq
FROM timeline_events e JOIN codex_book_owners o ON e.book_id=o.id AND e.profile_id=o.profile_id
WHERE o.series_id IS NOT NULL OR o.universe_id IS NOT NULL;
UPDATE timeline_events AS e SET book_id=NULL, series_id=m.series_id, universe_id=m.universe_id,
    origin_series_id=m.source_series, event_order=m.seq FROM event_moves m WHERE m.id=e.id;
DROP TABLE event_moves;
UPDATE codex_entities AS e SET book_id=NULL, series_id=o.series_id, universe_id=o.universe_id,
    origin_series_id=o.source_series FROM codex_book_owners o
WHERE e.book_id=o.id AND e.profile_id=o.profile_id AND (o.series_id IS NOT NULL OR o.universe_id IS NOT NULL);

CREATE TRIGGER codex_promote_book AFTER UPDATE OF universe_id, series_id ON books
WHEN NEW.deleted_at IS NULL AND (EXISTS (SELECT 1 FROM codex_book_owners WHERE id=NEW.id AND (universe_id IS NOT NULL OR series_id IS NOT NULL))) BEGIN
    UPDATE codex_entities SET origin_book_id=COALESCE(origin_book_id,book_id), origin_series_id=COALESCE(origin_series_id, NEW.series_id),
        book_id=NULL, series_id=(SELECT series_id FROM codex_book_owners WHERE id=NEW.id), universe_id=(SELECT universe_id FROM codex_book_owners WHERE id=NEW.id)
    WHERE book_id=NEW.id AND profile_id=NEW.profile_id;
    UPDATE timeline_events SET origin_book_id=COALESCE(origin_book_id,book_id), origin_series_id=COALESCE(origin_series_id, NEW.series_id),
        event_order=event_order+1+COALESCE((SELECT MAX(event_order) FROM timeline_events
          WHERE profile_id=NEW.profile_id AND (universe_id=(SELECT universe_id FROM codex_book_owners WHERE id=NEW.id) OR series_id=(SELECT series_id FROM codex_book_owners WHERE id=NEW.id))), -1),
        book_id=NULL, series_id=(SELECT series_id FROM codex_book_owners WHERE id=NEW.id), universe_id=(SELECT universe_id FROM codex_book_owners WHERE id=NEW.id)
    WHERE book_id=NEW.id AND profile_id=NEW.profile_id;
END;

CREATE TRIGGER codex_promote_series AFTER UPDATE OF universe_id ON book_series
WHEN NEW.deleted_at IS NULL AND NEW.universe_id IS NOT NULL BEGIN
    UPDATE codex_entities SET origin_series_id=COALESCE(origin_series_id,series_id),
        book_id=NULL, series_id=NULL, universe_id=NEW.universe_id
    WHERE series_id=NEW.id AND profile_id=NEW.profile_id;
    UPDATE timeline_events SET origin_series_id=COALESCE(origin_series_id,series_id),
        event_order=event_order+1+COALESCE((SELECT MAX(event_order) FROM timeline_events
          WHERE profile_id=NEW.profile_id AND (universe_id=NEW.universe_id OR series_id=NULL)), -1),
        book_id=NULL, series_id=NULL, universe_id=NEW.universe_id
    WHERE series_id=NEW.id AND profile_id=NEW.profile_id;
END;

CREATE TEMP TABLE codex_integrity (violations INTEGER CHECK(violations=0));
INSERT INTO codex_integrity SELECT count(*) FROM pragma_foreign_key_check;
DROP TABLE codex_integrity;
PRAGMA defer_foreign_keys = OFF;
