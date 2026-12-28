import { Link } from "react-router";
import { useProfile } from "@/hooks/useProfile";
import { useCodexContexts } from "@/hooks/useCodex";
import { codexHref, contextKey } from "@/utils/codexHub";

export function LibraryArchives() {
  const { profile } = useProfile();
  const { contexts } = useCodexContexts(profile?.id);
  const archived = contexts.filter(item => item.is_archived);
  if (!archived.length) return null;
  return (
    <details className="border-t border-border py-4 text-sm">
      <summary className="cursor-pointer text-muted">Códices arquivados ({archived.length})</summary>
      {archived.map(item => <Link className="block truncate p-2 hover:underline" key={contextKey(item)}
        to={codexHref(item, "all", "overview")}>{item.name}</Link>)}
    </details>
  );
}
