import type { useChapterEditor } from "./useChapterEditor";
import type { useReview } from "@/hooks/useReview";
import type { useChapterVersions } from "@/hooks/useChapterVersions";
import type { EditorRightPanelController } from "./useEditorRightPanelState";

export interface MainProps {
  bookId: string;
  chapterId: string;
}

export interface MainEditorState {
  ed: ReturnType<typeof useChapterEditor>;
  rev: ReturnType<typeof useReview>;
  ver: ReturnType<typeof useChapterVersions>;
  rightPanel: EditorRightPanelController;
  isReviewOpen: boolean;
  setIsReviewOpen: (open: boolean) => void;
  isVersionOpen: boolean;
  setIsVersionOpen: (open: boolean) => void;
  isCodexOpen: boolean;
  setIsCodexOpen: (open: boolean) => void;
  headingNumber: string;
}
