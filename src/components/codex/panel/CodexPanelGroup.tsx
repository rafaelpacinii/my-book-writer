import { CodexPanelEntityRow } from "./CodexPanelEntityRow";
import type { CodexScopeInput, ContextualCodexEntity } from "@/types/codex";
import styles from "./codexPanel.module.css";

interface Props {
  title: string;
  list: ContextualCodexEntity[];
  scope: CodexScopeInput;
  showOrigin?: boolean;
  onSelect: (id: string) => void;
}

export function CodexPanelGroup({ title, list, scope, showOrigin = false, onSelect }: Props) {
  if (list.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className={styles.groupTitle}><span>{title}</span><span>{list.length}</span></h3>
      <div className="flex flex-col gap-0.5">
        {list.map((item) => (
          <CodexPanelEntityRow key={item.entity.id} item={item} scope={scope}
            showOrigin={showOrigin} onSelect={onSelect} />
        ))}
      </div>
    </section>
  );
}
