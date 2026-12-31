import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  attachAssetReference,
  cancelStagedAsset,
  cleanupOrphanedStagingAssets,
  commitStagedAsset,
  detachAssetReference,
  getSharedAsset,
  listAssetReferences,
  readAssetMedia,
  stageSharedAsset,
} from "./assets";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const storage = new Map<string, string>();

describe("shared assets API (C05 browser contract)", () => {
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stages, commits, isolates by profile, and preserves shared originals on detach", async () => {
    const staged = await stageSharedAsset({
      profile_id: "profile-a",
      asset_kind: "cover",
      owner_kind: "draft_session",
      owner_id: "draft-1",
      original_filename: "capa.png",
      data_base64: PNG_DATA_URL,
    });
    expect(staged.status).toBe("staging");
    expect(staged.storage_key.startsWith("staging/assets/profile-a/draft_session/draft-1/")).toBe(true);
    expect(await getSharedAsset("profile-b", staged.id)).toBeNull();
    expect(await cancelStagedAsset("profile-b", staged.id)).toBe(false);

    const committed = await commitStagedAsset({
      profile_id: "profile-a",
      asset_id: staged.id,
      target_owner_kind: "book",
      target_owner_id: "book-1",
      role: "cover",
    });
    expect(committed.status).toBe("active");
    expect(committed.storage_key.startsWith("images/shared/profile-a/")).toBe(true);
    expect(committed.reference_count).toBe(1);

    await attachAssetReference({
      profile_id: "profile-a",
      asset_id: committed.id,
      owner_kind: "codex_entity",
      owner_id: "ent-1",
      role: "gallery",
    });
    expect(await listAssetReferences("profile-a", committed.id)).toHaveLength(2);

    const firstDetach = await detachAssetReference({
      profile_id: "profile-a",
      asset_id: committed.id,
      owner_kind: "book",
      owner_id: "book-1",
      role: "cover",
      delete_unreferenced: true,
    });
    expect(firstDetach.remaining_references).toBe(1);
    expect(firstDetach.original_preserved).toBe(true);
    expect(firstDetach.asset_deleted).toBe(false);
    expect(await readAssetMedia({ profile_id: "profile-a", asset_id: committed.id, variant: "original" })).toBe(PNG_DATA_URL);

    const lastDetach = await detachAssetReference({
      profile_id: "profile-a",
      asset_id: committed.id,
      owner_kind: "codex_entity",
      owner_id: "ent-1",
      role: "gallery",
      delete_unreferenced: true,
    });
    expect(lastDetach.remaining_references).toBe(0);
    expect(lastDetach.asset_deleted).toBe(true);
    expect(await getSharedAsset("profile-a", committed.id)).toBeNull();
  });

  it("rejects invalid formats and cleans up canceled or stale staging assets", async () => {
    await expect(
      stageSharedAsset({
        profile_id: "profile-a",
        asset_kind: "gallery",
        owner_kind: "codex_entity",
        owner_id: "ent-1",
        original_filename: "evil.html",
        data_base64: "data:text/html;base64,PGgxPk9pPC9oMT4=",
      }),
    ).rejects.toThrow(/PNG, JPEG ou WebP/);

    const temp = await stageSharedAsset({
      profile_id: "profile-a",
      asset_kind: "sheet_draft",
      owner_kind: "draft_session",
      owner_id: "sess-1",
      original_filename: "temp.png",
      data_base64: PNG_DATA_URL,
    });
    expect(await cancelStagedAsset("profile-a", temp.id)).toBe(true);
    expect(await getSharedAsset("profile-a", temp.id)).toBeNull();

    const orphan = await stageSharedAsset({
      profile_id: "profile-a",
      asset_kind: "temp",
      owner_kind: "draft_session",
      owner_id: "sess-old",
      original_filename: "orphan.png",
      data_base64: PNG_DATA_URL,
    });
    const cleaned = await cleanupOrphanedStagingAssets("profile-a", 0);
    expect(cleaned.removed_records).toBe(1);
    expect(await getSharedAsset("profile-a", orphan.id)).toBeNull();
  });
});
