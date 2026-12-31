import { useState } from "react";
import { cancelStagedAsset, stageSharedAsset } from "@/lib/api/assets";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
    reader.readAsDataURL(file);
  });
}

export function useDraftImages(flow: CodexDraftFlow) {
  const [uploading, setUploading] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const assets = flow.payload.staged_assets;

  async function onFiles(files: FileList | null) {
    if (!files?.length || !flow.profileId) return;
    setUploading(true);
    setLocalError(null);
    const ownerId = flow.draftId || "new-sheet";
    try {
      const next = [...assets];
      const nextPreviews = { ...previews };
      for (const file of Array.from(files)) {
        const dataUrl = await readAsDataUrl(file);
        const staged = await stageSharedAsset({
          profile_id: flow.profileId,
          asset_kind: "sheet_draft",
          owner_kind: "draft_session",
          owner_id: ownerId,
          original_filename: file.name,
          data_base64: dataUrl,
        });
        nextPreviews[staged.id] = dataUrl;
        next.push({ asset_id: staged.id, original_filename: file.name, caption: "", is_primary: next.length === 0 });
      }
      setPreviews(nextPreviews);
      flow.setPayload((prev) => ({ ...prev, staged_assets: next }));
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Falha ao preparar imagem.");
    } finally {
      setUploading(false);
    }
  }

  async function removeAsset(assetId: string) {
    if (flow.profileId) await cancelStagedAsset(flow.profileId, assetId);
    flow.setPayload((prev) => ({
      ...prev,
      staged_assets: prev.staged_assets.filter((a) => a.asset_id !== assetId),
    }));
  }

  function setPrimary(assetId: string) {
    flow.setPayload((prev) => ({
      ...prev,
      staged_assets: prev.staged_assets.map((a) => ({ ...a, is_primary: a.asset_id === assetId })),
    }));
  }

  return { assets, uploading, previews, localError, onFiles, removeAsset, setPrimary };
}
