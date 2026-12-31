-- Fase 19.1 (C05): Ativos compartilhados, isolamento por perfil/proprietário,
-- ciclo de vida staging/active, orientação EXIF e referências compartilhadas.
PRAGMA defer_foreign_keys = ON;

CREATE TABLE image_assets_next (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    book_id TEXT REFERENCES books(id) ON DELETE RESTRICT,
    codex_entity_id TEXT REFERENCES codex_entities(id) ON DELETE RESTRICT,
    asset_kind TEXT NOT NULL DEFAULT 'cover'
        CHECK (asset_kind IN ('cover', 'gallery', 'sheet_draft', 'map', 'temp')),
    owner_kind TEXT NOT NULL DEFAULT 'book'
        CHECK (owner_kind IN ('book', 'codex_entity', 'series', 'universe', 'profile', 'draft_session')),
    owner_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('staging', 'active')),
    orientation INTEGER NOT NULL DEFAULT 1
        CHECK (orientation BETWEEN 1 AND 8),
    original_filename TEXT NOT NULL,
    storage_key TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL,
    width_px INTEGER NOT NULL CHECK (width_px > 0),
    height_px INTEGER NOT NULL CHECK (height_px > 0),
    byte_size INTEGER NOT NULL CHECK (byte_size > 0),
    sha256 TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (NOT (book_id IS NOT NULL AND codex_entity_id IS NOT NULL))
);

INSERT INTO image_assets_next (
    id, profile_id, book_id, codex_entity_id,
    asset_kind, owner_kind, owner_id, status, orientation,
    original_filename, storage_key, mime_type,
    width_px, height_px, byte_size, sha256,
    created_at, updated_at
)
SELECT
    ia.id,
    COALESCE(
        (SELECT b.profile_id FROM books b WHERE b.id = ia.book_id),
        (SELECT e.profile_id FROM codex_entities e WHERE e.id = ia.codex_entity_id),
        (SELECT p.id FROM local_profiles p ORDER BY p.created_at LIMIT 1)
    ),
    ia.book_id,
    ia.codex_entity_id,
    CASE WHEN ia.codex_entity_id IS NOT NULL THEN 'gallery' ELSE 'cover' END,
    CASE WHEN ia.codex_entity_id IS NOT NULL THEN 'codex_entity' ELSE 'book' END,
    COALESCE(
        ia.codex_entity_id,
        ia.book_id,
        (SELECT p.id FROM local_profiles p ORDER BY p.created_at LIMIT 1)
    ),
    'active',
    1,
    ia.original_filename,
    ia.storage_key,
    ia.mime_type,
    ia.width_px,
    ia.height_px,
    ia.byte_size,
    ia.sha256,
    ia.created_at,
    ia.created_at
FROM image_assets ia;

DROP TABLE image_assets;
ALTER TABLE image_assets_next RENAME TO image_assets;

CREATE INDEX idx_image_assets_book_id ON image_assets(book_id);
CREATE INDEX idx_image_assets_codex ON image_assets(codex_entity_id);
CREATE INDEX idx_image_assets_profile_owner
    ON image_assets(profile_id, owner_kind, owner_id, status);
CREATE INDEX idx_image_assets_status_created
    ON image_assets(status, created_at);

CREATE TABLE asset_references (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES local_profiles(id) ON DELETE RESTRICT,
    asset_id TEXT NOT NULL REFERENCES image_assets(id) ON DELETE RESTRICT,
    owner_kind TEXT NOT NULL
        CHECK (owner_kind IN ('book', 'codex_entity', 'series', 'universe', 'profile', 'draft_session', 'map', 'cover_project')),
    owner_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'attachment',
    created_at TEXT NOT NULL,
    UNIQUE (asset_id, owner_kind, owner_id, role)
);

CREATE INDEX idx_asset_references_asset ON asset_references(asset_id);
CREATE INDEX idx_asset_references_owner ON asset_references(profile_id, owner_kind, owner_id);

-- Backfill referências de capas/ativos de livro existentes.
INSERT OR IGNORE INTO asset_references (id, profile_id, asset_id, owner_kind, owner_id, role, created_at)
SELECT
    'ref-book-' || ia.id,
    ia.profile_id,
    ia.id,
    'book',
    ia.book_id,
    'cover',
    ia.created_at
FROM image_assets ia
WHERE ia.book_id IS NOT NULL;

-- Backfill referências ativas da galeria do Códice.
INSERT OR IGNORE INTO asset_references (id, profile_id, asset_id, owner_kind, owner_id, role, created_at)
SELECT
    'ref-gallery-' || cei.id,
    ia.profile_id,
    cei.image_asset_id,
    'codex_entity',
    cei.entity_id,
    'gallery',
    cei.created_at
FROM codex_entity_images cei
JOIN image_assets ia ON ia.id = cei.image_asset_id
WHERE cei.deleted_at IS NULL;

-- Garante ausência de violações de FK antes de encerrar defer_foreign_keys.
CREATE TEMP TABLE shared_assets_c05_integrity (violations INTEGER CHECK (violations = 0));
INSERT INTO shared_assets_c05_integrity SELECT count(*) FROM pragma_foreign_key_check;
DROP TABLE shared_assets_c05_integrity;

PRAGMA defer_foreign_keys = OFF;
