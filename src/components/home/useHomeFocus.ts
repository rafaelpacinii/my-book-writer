import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";

// A history return can point to a book that has since moved between sections.
let origin: { key: string; href: string } | undefined;

export function useHomeFocus(loading: boolean, error: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  const retrying = useRef(false);
  const { key } = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    function remember(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link) origin = { key, href: link.href };
    }
    root.addEventListener("click", remember);
    return () => root.removeEventListener("click", remember);
  }, [key]);

  useEffect(() => {
    const root = ref.current;
    if (!root || loading) return;
    const returning = navigation === "POP" && origin?.key === key;
    if (!returning && !retrying.current) return;
    const previous = returning ? Array.from(root.querySelectorAll("a")).find(a => a.href === origin?.href) : null;
    if (returning) origin = undefined;
    retrying.current = false;
    const target = previous ?? root.querySelector<HTMLElement>(error ? '[role="alert"] button' : "[data-home-primary]");
    target?.focus();
  }, [key, navigation, loading, error]);

  return { ref, afterRetry: () => { retrying.current = true; } };
}
