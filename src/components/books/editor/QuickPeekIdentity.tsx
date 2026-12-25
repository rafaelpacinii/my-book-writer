import { CodexImageView } from "@/components/codex/CodexImageView";
import { codexLabels } from "@/utils/codexHub";
import type { CodexScopeInput, CodexSheet } from "@/types/codex";

export function QuickPeekIdentity({ sheet, scope }: { sheet: CodexSheet; scope: CodexScopeInput }) {
  const { entity, images } = sheet;
  const primary = images.find(image => image.is_primary) ?? images[0];
  const meta = [codexLabels[entity.kind].singular, entity.role, entity.archetype, entity.status];

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-soft font-display text-3xl text-primary">
          {primary ? (
            <CodexImageView scope={scope} entity={entity.id} image={primary.id}
              alt={primary.caption || "Imagem principal de " + entity.name} />
          ) : <span aria-hidden="true">{entity.name.trim().slice(0, 1).toUpperCase()}</span>}
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-tight">{entity.name}</h3>
          <p className="mt-1 text-xs text-muted">{meta.filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      {entity.summary && <p className="text-sm leading-relaxed">{entity.summary}</p>}
    </>
  );
}
