import { useSearchParams } from "react-router";
import { Main as CodexEditorMain } from "@/components/codex/editor/Main";

export function CodexEditorRoute() {
  const [params] = useSearchParams();
  return (
    <CodexEditorMain
      bookId={params.get("bookId")}
      seriesId={params.get("seriesId")} universeId={params.get("universeId")}
      entityId={params.get("entityId") ?? ""}
      fieldId={params.get("fieldId") ?? ""}
    />
  );
}
