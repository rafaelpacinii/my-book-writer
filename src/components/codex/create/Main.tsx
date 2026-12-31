import { Navigate } from "react-router";
import { DiscardChangesModal } from "@/components/books/settings/DiscardChangesModal";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { useCodexDraftFlow } from "@/hooks/useCodexDraftFlow";
import { CreateSheetHeader } from "./CreateSheetHeader";
import { CreateStepNav } from "./CreateStepNav";
import { CreateStepFooter } from "./CreateStepFooter";
import { StepTemplate } from "./StepTemplate";
import { StepIdentity } from "./StepIdentity";
import { StepCategories } from "./StepCategories";
import { StepImages } from "./StepImages";
import { StepLinks } from "./StepLinks";
import { StepReview } from "./StepReview";
import { TemplateSwitchModal } from "./TemplateSwitchModal";
import styles from "./createSheet.module.css";

export function Main() {
  const flow = useCodexDraftFlow();
  if (!flow.isLoading && !flow.scope) return <Navigate to="/library" replace />;
  return (
    <LoadingRegion isLoading={flow.isLoading} label="Preparando criação da ficha"
      skeleton={<div className="skeleton-pulse h-48 rounded-xl" />}>
      <div className={styles.wrap}>
        <CreateSheetHeader flow={flow} />
        {flow.errorMsg && <p role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2 text-xs text-danger">{flow.errorMsg}</p>}
        <div className={styles.shell}>
          <CreateStepNav flow={flow} />
          <div className={styles.panel}>
            {flow.step === "template" && <StepTemplate flow={flow} />}
            {flow.step === "identity" && <StepIdentity flow={flow} />}
            {flow.step === "categories" && <StepCategories flow={flow} />}
            {flow.step === "images" && <StepImages flow={flow} />}
            {flow.step === "links" && <StepLinks flow={flow} />}
            {flow.step === "review" && <StepReview flow={flow} />}
            <CreateStepFooter flow={flow} />
          </div>
        </div>
        <TemplateSwitchModal flow={flow} />
        <DiscardChangesModal isOpen={flow.discardOpen} onClose={() => flow.setDiscardOpen(false)}
          onDiscard={() => void flow.confirmDiscard()} />
      </div>
    </LoadingRegion>
  );
}
