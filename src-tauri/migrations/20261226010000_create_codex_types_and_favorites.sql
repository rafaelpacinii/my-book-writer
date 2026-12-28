-- C03: Tipos extensíveis do Códice e favoritos em fichas (aditiva, compatível com legados).
CREATE TABLE codex_entity_types (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    slug TEXT NOT NULL CHECK (length(trim(slug)) BETWEEN 1 AND 80),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
    plural_name TEXT NOT NULL CHECK (length(trim(plural_name)) BETWEEN 1 AND 80),
    family TEXT NOT NULL CHECK (family IN ('character', 'location', 'lore')),
    icon TEXT NOT NULL DEFAULT 'sparkles',
    can_be_pov INTEGER NOT NULL DEFAULT 0 CHECK (can_be_pov IN (0, 1)),
    can_be_location INTEGER NOT NULL DEFAULT 0 CHECK (can_be_location IN (0, 1)),
    default_template_id TEXT REFERENCES codex_templates(id) ON DELETE SET NULL,
    is_system INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
    position INTEGER NOT NULL CHECK (position >= 0),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
);

CREATE UNIQUE INDEX idx_codex_entity_types_slug
    ON codex_entity_types(profile_id, slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_entity_types_profile
    ON codex_entity_types(profile_id, position) WHERE deleted_at IS NULL;

ALTER TABLE codex_entities
    ADD COLUMN entity_type_id TEXT REFERENCES codex_entity_types(id) ON DELETE RESTRICT;
ALTER TABLE codex_entities
    ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1));

CREATE INDEX idx_codex_entities_type
    ON codex_entities(profile_id, entity_type_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_codex_entities_favorite
    ON codex_entities(profile_id, is_favorite) WHERE deleted_at IS NULL AND is_favorite = 1;
