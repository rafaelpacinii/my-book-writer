import { useEffect, useState } from "react";
import { Link } from "react-router";
import { FileEdit } from "lucide-react";
import { listCodexDrafts } from "@/lib/api/codexDrafts";
import { codexNewSheetHref } from "@/utils/codexHub";
import type { CodexScopeInput } from "@/types/codex";
import type { CodexDraftPayload, CodexSheetDraft } from "@/types/codexDraft";

export function CodexDraftResumeBanner({ scope, archived }: { scope: CodexScopeInput | null; archived: boolean }) {
  const [draft, setDraft] = useState<CodexSheetDraft | null>(null);
  const scopeKey = scope ? `${scope.profile_id}:${scope.book_id ?? ""}:${scope.series_id ?? ""}:${scope.universe_id ?? ""}` : "";

  useEffect(() => {
    if (!scope || archived) { setDraft(null); return; }
    let active = true;
    void listCodexDrafts(scope)
      .then((rows) => { if (active) setDraft(rows[0] ?? null); })
      .catch(() => { if (active) setDraft(null); });
    return () => { active = false; };
  }, [scopeKey, archived]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!scope || !draft || archived) return null;
  let draftName = "Ficha sem título";
  try {
    const parsed = JSON.parse(draft.payload_json) as Partial<CodexDraftPayload>;
    if (parsed.name?.trim()) draftName = parsed.name.trim();
  } catch { /* fallback */ }

  return (
    <section aria-label="Rascunho em andamento" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary-soft px-4 py-2.5">
      <p className="flex items-center gap-2 text-xs text-foreground">
        <FileEdit size={15} aria-hidden="true" className="shrink-0 text-primary" />
        <span>Rascunho salvo: <strong>{draftName}</strong></span>
      </p>
      <Link to={codexNewSheetHref(scope, { draftId: draft.id })} className="text-xs font-semibold text-primary hover:underline">
        Retomar rascunho
      </Link>
    </section>
  );
}
