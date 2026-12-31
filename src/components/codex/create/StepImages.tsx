import { ImagePlus } from "lucide-react";
import { DraftImageRow } from "./DraftImageRow";
import { useDraftImages } from "./useDraftImages";
import type { CodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import styles from "./createSheet.module.css";

export function StepImages({ flow }: { flow: CodexDraftFlow }) {
  const vm = useDraftImages(flow);
  return (
    <section aria-label="Imagens" data-gallery-mode="draft" className="flex flex-col gap-4">
      <div>
        <h2 className={styles.panelTitle}>Imagens <span className="font-sans text-xs font-normal text-muted">· Complemento opcional</span></h2>
        <p className="mt-1 text-xs text-muted">As imagens ficam isoladas no rascunho até a conclusão da ficha (C05).</p>
      </div>
      <label className="inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-surface-hover">
        <ImagePlus size={15} aria-hidden="true" />{vm.uploading ? "Preparando…" : "Adicionar imagens"}
        <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" disabled={vm.uploading || flow.archived}
          onChange={(e) => { void vm.onFiles(e.target.files); e.target.value = ""; }} />
      </label>
      {vm.localError && <p role="alert" className="text-xs text-danger">{vm.localError}</p>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {vm.assets.map((item) => (
          <DraftImageRow key={item.asset_id} item={item} preview={vm.previews[item.asset_id]}
            onSetPrimary={() => vm.setPrimary(item.asset_id)} onRemove={() => void vm.removeAsset(item.asset_id)} />
        ))}
      </ul>
    </section>
  );
}
