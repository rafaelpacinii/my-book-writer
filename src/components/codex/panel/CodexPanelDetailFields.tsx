import type { CodexField, ContextualCodexEntity } from "@/types/codex";
import { splitFilledCodexFields } from "@/utils/codexDetailFields";
import styles from "./codexPanel.module.css";

interface Props {
  fields: CodexField[];
  allItems: ContextualCodexEntity[];
  resolvedNames?: Record<string, string>;
  onNavigateEntity: (id: string) => void;
}

export function CodexPanelDetailFields({ fields, allItems, resolvedNames = {}, onNavigateEntity }: Props) {
  const byId = new Map(allItems.map((i) => [i.entity.id, i.entity.name]));
  const { scalars, longs, refs } = splitFilledCodexFields(fields);
  if (scalars.length === 0 && longs.length === 0 && refs.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {scalars.length > 0 && (
        <dl className={styles.attrGrid}>
          {scalars.map((f) => (
            <div key={f.id} className="contents">
              <dt className="truncate text-muted">{f.label}</dt>
              <dd className="m-0 font-medium text-foreground">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {longs.map((f) => (
        <section key={f.id}>
          <h4 className={styles.groupTitle}>{f.label}</h4>
          {f.tags ? (
            <div className="flex flex-wrap gap-1">
              {f.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px]">{tag}</span>
              ))}
            </div>
          ) : <p className="m-0 text-xs leading-relaxed text-foreground">{f.text}</p>}
        </section>
      ))}
      {refs.map((f) => (
        <section key={f.id}>
          <h4 className={styles.groupTitle}>{f.label}</h4>
          <div className="flex flex-col gap-1">
            {f.ids.map((id) => (
              <button key={id} type="button" onClick={() => onNavigateEntity(id)}
                className="flex items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-surface-hover">
                <span className="truncate">{resolvedNames[id] ?? byId.get(id) ?? "Ficha indisponível"}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
