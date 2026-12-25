import { useState } from "react";
import { useNavigate } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { setCompletedOnboarding } from "@/utils/onboarding";

export type OnboardingView = "welcome" | "auth" | "offline";

export function useOfflineOnboarding() {
  const navigate = useNavigate();
  const { updateDisplayName } = useProfile();
  const [view, setView] = useState<OnboardingView>("welcome");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submitOffline = async (name: string) => {
    if (isSaving) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      await updateDisplayName(name);
      setCompletedOnboarding(true);
      void navigate("/home");
    } catch (failure: unknown) {
      setSaveError(
        failure instanceof Error && failure.message
          ? failure.message
          : "Não foi possível salvar seu perfil local. Tente novamente.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return {
    view,
    isSaving,
    saveError,
    openAuth: () => { setSaveError(null); setView("auth"); },
    openOffline: () => { setSaveError(null); setView("offline"); },
    backToWelcome: () => { setSaveError(null); setView("welcome"); },
    submitOffline,
  };
}
