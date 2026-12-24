import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { hasCompletedOnboarding } from "@/utils/onboarding";
import { Main as AuthMain } from "@/components/auth/Main";

export function Main() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    if (hasCompletedOnboarding()) {
      void navigate("/home", { replace: true });
    } else {
      setShowAuth(true);
      setChecking(false);
    }
  }, [navigate]);

  if (checking && !showAuth) {
    return <div className="min-h-screen bg-background" />;
  }

  return <AuthMain />;
}
