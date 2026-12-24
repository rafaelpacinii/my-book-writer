import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useInternalLinkNavigation } from "@/hooks/useInternalLinkNavigation";

export function useSaveBeforeNavigation(enabled: boolean, save: () => Promise<boolean>) {
  const go = useNavigate();
  const navigate = useCallback((href: string, proceed = () => { void go(href); }) => {
    void save().then((saved) => { if (saved) proceed(); });
  }, [go, save]);
  useInternalLinkNavigation(enabled, navigate);
}
