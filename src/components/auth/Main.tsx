import { useOfflineOnboarding } from "@/hooks/useOfflineOnboarding";
import { AuthHeader } from "./AuthHeader";
import { AuthArtwork } from "./AuthArtwork";
import { WelcomeView } from "./WelcomeView";
import { AuthForm } from "./AuthForm";
import { OfflineProfileView } from "./OfflineProfileView";

export function Main() {
  const onboarding = useOfflineOnboarding();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <AuthHeader />
      <main className="flex-1 flex items-center justify-center w-full max-w-[1440px] mx-auto px-8 lg:px-16 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 w-full items-start">
          <div className="hidden lg:flex justify-start">
            <AuthArtwork />
          </div>

          <div className="flex items-center justify-center lg:justify-start w-full">
            {onboarding.view === "welcome" && (
              <WelcomeView onGoToAuth={onboarding.openAuth} onContinueOffline={onboarding.openOffline} />
            )}
            {onboarding.view === "auth" && (
              <AuthForm onBack={onboarding.backToWelcome} onContinueOffline={onboarding.openOffline} />
            )}
            {onboarding.view === "offline" && (
              <OfflineProfileView
                onBack={onboarding.backToWelcome}
                onSubmit={onboarding.submitOffline}
                isLoading={onboarding.isSaving}
                saveError={onboarding.saveError}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
