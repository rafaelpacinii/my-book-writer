import styles from "./editorChrome.module.css";
import { EditorToolbarFormatting, type FormattingProps } from "./EditorToolbarFormatting";
import { EditorInsertMenu } from "./EditorInsertMenu";

export function EditorToolbar(props: FormattingProps) {
  return (
    <div role="group" aria-label="Formatação do texto" className={styles.tools}>
      <EditorToolbarFormatting {...props} />
      <EditorInsertMenu onFormat={props.onFormat} />
    </div>
  );
}
