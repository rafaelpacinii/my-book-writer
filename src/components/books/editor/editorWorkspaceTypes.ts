import type { useChapterEditor } from "./useChapterEditor";
import type { useReview } from "@/hooks/useReview";
import type { useChapterVersions } from "@/hooks/useChapterVersions";
import type { EditorRightPanelController } from "./useEditorRightPanelState";

export interface EditorWorkspaceProps {
  ed: ReturnType<typeof useChapterEditor>;
  rev: ReturnType<typeof useReview>;
  ver: ReturnType<typeof useChapterVersions>;
  rightPanel: EditorRightPanelController;
  chapterId: string;
  bookId: string;
  headingNumber: string;
  isCodexOpen: boolean;
}
