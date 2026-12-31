import { invoke } from "@tauri-apps/api/core";
import { publishDataChange } from "@/lib/data/changes";
import type {
  AssetOwnerKind,
  AssetReference,
  AssetReferenceOwnerKind,
  AttachAssetReferenceInput,
  CleanupStagingResult,
  CommitAssetInput,
  DetachAssetReferenceInput,
  DetachAssetResult,
  ReadAssetMediaInput,
  SharedAsset,
  StageAssetInput,
} from "@/types/asset";

const BROWSER_STORE_KEY = "my_book_writer_shared_assets_v1";
const MAX_BROWSER_ASSET_BYTES = 25 * 1024 * 1024;
const ALLOWED_DATA_PREFIXES = ["data:image/png;base64,", "data:image/jpeg;base64,", "data:image/webp;base64,"];

interface BrowserStore {
  assets: SharedAsset[];
  references: AssetReference[];
  dataById: Record<string, string>;
}

function isTauriEnvironment(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

function readStore(): BrowserStore {
  if (typeof window === "undefined") return { assets: [], references: [], dataById: {} };
  const raw = localStorage.getItem(BROWSER_STORE_KEY);
  if (!raw) return { assets: [], references: [], dataById: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<BrowserStore>;
    return {
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      references: Array.isArray(parsed.references) ? parsed.references : [],
      dataById: parsed.dataById && typeof parsed.dataById === "object" ? parsed.dataById : {},
    };
  } catch (error) {
    throw new Error("Não foi possível ler os ativos locais neste navegador.", { cause: error });
  }
}

function writeStore(store: BrowserStore): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(BROWSER_STORE_KEY, JSON.stringify(store));
  }
}

function makeId(prefix: string): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateDataUrl(dataUrl: string): { mime: string; ext: string; byteSize: number } {
  const prefix = ALLOWED_DATA_PREFIXES.find((p) => dataUrl.startsWith(p));
  if (!prefix) {
    throw new Error("Escolha uma imagem PNG, JPEG ou WebP válida.");
  }
  const base64 = dataUrl.slice(prefix.length);
  const byteSize = Math.floor((base64.length * 3) / 4);
  if (byteSize <= 0) throw new Error("O arquivo de imagem está vazio.");
  if (byteSize > MAX_BROWSER_ASSET_BYTES) throw new Error("Use imagens de até 25 MB.");
  const mime = prefix.slice(5, -8);
  const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
  return { mime, ext, byteSize };
}

function recount(store: BrowserStore, assetId: string): number {
  return store.references.filter((r) => r.asset_id === assetId).length;
}

export async function stageSharedAsset(input: StageAssetInput): Promise<SharedAsset> {
  if (!isTauriEnvironment()) {
    const { mime, ext, byteSize } = validateDataUrl(input.data_base64);
    const store = readStore();
    const id = makeId("asset");
    const now = new Date().toISOString();
    const asset: SharedAsset = {
      id,
      profile_id: input.profile_id,
      book_id: null,
      codex_entity_id: null,
      asset_kind: input.asset_kind,
      owner_kind: input.owner_kind,
      owner_id: input.owner_id,
      status: "staging",
      orientation: 1,
      original_filename: input.original_filename.trim() || `imagem.${ext}`,
      storage_key: `staging/assets/${input.profile_id}/${input.owner_kind}/${input.owner_id}/${id}.${ext}`,
      mime_type: mime,
      width_px: 1,
      height_px: 1,
      byte_size: byteSize,
      sha256: `browser-${id}`,
      created_at: now,
      updated_at: now,
      reference_count: 0,
    };
    store.assets.push(asset);
    store.dataById[id] = input.data_base64;
    writeStore(store);
    return asset;
  }
  return invoke<SharedAsset>("stage_shared_asset", { input });
}

export async function commitStagedAsset(input: CommitAssetInput): Promise<SharedAsset> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const asset = store.assets.find(
      (a) => a.id === input.asset_id && a.profile_id === input.profile_id && a.status === "staging",
    );
    if (!asset) throw new Error("Ativo temporário não encontrado.");
    const ownerKind = input.target_owner_kind ?? asset.owner_kind;
    const ownerId = input.target_owner_id ?? asset.owner_id;
    const ext = asset.storage_key.split(".").pop() ?? "png";
    asset.status = "active";
    asset.asset_kind = input.asset_kind ?? asset.asset_kind;
    asset.owner_kind = ownerKind;
    asset.owner_id = ownerId;
    asset.book_id = ownerKind === "book" ? ownerId : null;
    asset.codex_entity_id = ownerKind === "codex_entity" ? ownerId : null;
    asset.storage_key = `images/shared/${input.profile_id}/${asset.id}.${ext}`;
    asset.updated_at = new Date().toISOString();
    const role = input.role ?? "attachment";
    if (!store.references.some((r) => r.asset_id === asset.id && r.owner_kind === ownerKind && r.owner_id === ownerId && r.role === role)) {
      store.references.push({
        id: makeId("ref"),
        profile_id: input.profile_id,
        asset_id: asset.id,
        owner_kind: ownerKind,
        owner_id: ownerId,
        role,
        created_at: asset.updated_at,
      });
    }
    asset.reference_count = recount(store, asset.id);
    writeStore(store);
    publishDataChange("assets");
    return { ...asset };
  }
  const result = await invoke<SharedAsset>("commit_staged_asset", { input });
  publishDataChange("assets");
  return result;
}

export async function cancelStagedAsset(profileId: string, assetId: string): Promise<boolean> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const idx = store.assets.findIndex(
      (a) => a.id === assetId && a.profile_id === profileId && a.status === "staging",
    );
    if (idx === -1) return false;
    store.assets.splice(idx, 1);
    delete store.dataById[assetId];
    writeStore(store);
    return true;
  }
  return invoke<boolean>("cancel_staged_asset", { profileId, assetId });
}

export async function importSharedAsset(
  input: StageAssetInput,
  role?: string | null,
): Promise<SharedAsset> {
  if (!isTauriEnvironment()) {
    const staged = await stageSharedAsset(input);
    try {
      return await commitStagedAsset({
        profile_id: input.profile_id,
        asset_id: staged.id,
        target_owner_kind: input.owner_kind,
        target_owner_id: input.owner_id,
        asset_kind: input.asset_kind,
        role: role ?? "attachment",
      });
    } catch (error) {
      await cancelStagedAsset(input.profile_id, staged.id);
      throw error;
    }
  }
  const result = await invoke<SharedAsset>("import_shared_asset", {
    input,
    role: role ?? null,
  });
  publishDataChange("assets");
  return result;
}

export async function getSharedAsset(
  profileId: string,
  assetId: string,
): Promise<SharedAsset | null> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const asset = store.assets.find((a) => a.id === assetId && a.profile_id === profileId);
    return asset ? { ...asset, reference_count: recount(store, asset.id) } : null;
  }
  return invoke<SharedAsset | null>("get_shared_asset", { profileId, assetId });
}

export async function listOwnerAssets(
  profileId: string,
  ownerKind: AssetOwnerKind,
  ownerId: string,
): Promise<SharedAsset[]> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const refIds = new Set(
      store.references
        .filter((r) => r.profile_id === profileId && r.owner_kind === ownerKind && r.owner_id === ownerId)
        .map((r) => r.asset_id),
    );
    return store.assets
      .filter((a) => a.profile_id === profileId && ((a.owner_kind === ownerKind && a.owner_id === ownerId) || refIds.has(a.id)))
      .map((a) => ({ ...a, reference_count: recount(store, a.id) }));
  }
  return invoke<SharedAsset[]>("list_owner_assets", { profileId, ownerKind, ownerId });
}

export async function attachAssetReference(
  input: AttachAssetReferenceInput,
): Promise<AssetReference> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const asset = store.assets.find(
      (a) => a.id === input.asset_id && a.profile_id === input.profile_id && a.status === "active",
    );
    if (!asset) throw new Error("Ativo não encontrado neste perfil.");
    const role = input.role ?? "attachment";
    const existing = store.references.find(
      (r) =>
        r.asset_id === input.asset_id &&
        r.owner_kind === input.owner_kind &&
        r.owner_id === input.owner_id &&
        r.role === role,
    );
    if (existing) return existing;
    const ref: AssetReference = {
      id: makeId("ref"),
      profile_id: input.profile_id,
      asset_id: input.asset_id,
      owner_kind: input.owner_kind,
      owner_id: input.owner_id,
      role,
      created_at: new Date().toISOString(),
    };
    store.references.push(ref);
    asset.reference_count = recount(store, asset.id);
    writeStore(store);
    publishDataChange("assets");
    return ref;
  }
  const ref = await invoke<AssetReference>("attach_asset_reference", { input });
  publishDataChange("assets");
  return ref;
}

export async function detachAssetReference(
  input: DetachAssetReferenceInput,
): Promise<DetachAssetResult> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const asset = store.assets.find(
      (a) => a.id === input.asset_id && a.profile_id === input.profile_id,
    );
    if (!asset) throw new Error("Ativo não encontrado neste perfil.");
    store.references = store.references.filter(
      (r) =>
        !(
          r.profile_id === input.profile_id &&
          r.asset_id === input.asset_id &&
          r.owner_kind === input.owner_kind &&
          r.owner_id === input.owner_id &&
          (!input.role || r.role === input.role)
        ),
    );
    const remaining = recount(store, input.asset_id);
    let assetDeleted = false;
    if (remaining === 0 && input.delete_unreferenced) {
      store.assets = store.assets.filter((a) => a.id !== input.asset_id);
      delete store.dataById[input.asset_id];
      assetDeleted = true;
    } else {
      asset.reference_count = remaining;
    }
    writeStore(store);
    publishDataChange("assets");
    return {
      asset_id: input.asset_id,
      remaining_references: remaining,
      original_preserved: !assetDeleted,
      asset_deleted: assetDeleted,
    };
  }
  const res = await invoke<DetachAssetResult>("detach_asset_reference", { input });
  publishDataChange("assets");
  return res;
}

export async function listAssetReferences(
  profileId: string,
  assetId: string,
): Promise<AssetReference[]> {
  if (!isTauriEnvironment()) {
    return readStore().references.filter(
      (r) => r.profile_id === profileId && r.asset_id === assetId,
    );
  }
  return invoke<AssetReference[]>("list_asset_references", { profileId, assetId });
}

export async function readAssetMedia(input: ReadAssetMediaInput): Promise<string> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const asset = store.assets.find(
      (a) => a.id === input.asset_id && a.profile_id === input.profile_id,
    );
    if (!asset) throw new Error("Ativo não encontrado neste perfil.");
    const data = store.dataById[asset.id];
    if (!data) throw new Error("A imagem não está disponível neste navegador.");
    return data;
  }
  return invoke<string>("read_asset_media", { input });
}

export async function cleanupOrphanedStagingAssets(
  profileId?: string | null,
  maxAgeSecs = 86_400,
): Promise<CleanupStagingResult> {
  if (!isTauriEnvironment()) {
    const store = readStore();
    const cutoff = Date.now() - Math.max(0, maxAgeSecs) * 1000;
    const keep: SharedAsset[] = [];
    let removed = 0;
    for (const asset of store.assets) {
      const stale =
        asset.status === "staging" &&
        (!profileId || asset.profile_id === profileId) &&
        Date.parse(asset.created_at) <= cutoff;
      if (stale) {
        delete store.dataById[asset.id];
        removed += 1;
      } else {
        keep.push(asset);
      }
    }
    store.assets = keep;
    writeStore(store);
    return { removed_records: removed, removed_files: removed };
  }
  return invoke<CleanupStagingResult>("cleanup_orphaned_staging_assets", {
    profileId: profileId ?? null,
    maxAgeSecs,
  });
}

export type { AssetReferenceOwnerKind };
