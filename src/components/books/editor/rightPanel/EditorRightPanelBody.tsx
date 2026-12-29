import { ChaptersTabPanel } from "./ChaptersTabPanel";
import { ReviewTabPanel } from "./ReviewTabPanel";
import { VersionsTabPanel } from "./VersionsTabPanel";
import type { EditorRightPanelController } from "../useEditorRightPanelState";
import type { useChapterEditor } from "../useChapterEditor";
import type { useReview } from "@/hooks/useReview";
import type { useChapterVersions } from "@/hooks/useChapterVersions";

interface Props {
  controller: EditorRightPanelController;
  ed: ReturnType<typeof useChapterEditor>;
  rev: ReturnType<typeof useReview>;
  ver: ReturnType<typeof useChapterVersions>;
  bookId: string;
  chapterId: string;
}

export function EditorRightPanelBody({ controller, ed, rev, ver, bookId, chapterId }: Props) {
  if (controller.activeTab === "chapters") {
    return (
      <ChaptersTabPanel
        chapters={ed.chapters}
        currentChapterId={chapterId}
        onSelectChapter={ed.handleSelectChapter}
        onDeleteChapter={ed.requestDeleteChapter}
        onNewChapterClick={() => ed.setIsNewChapterModalOpen(true)}
        onReorderChapters={ed.handleReorderChapters}
      />
    );
  }
  if (controller.activeTab === "review") {
    return <ReviewTabPanel review={rev} onShowText={controller.closeRightPanel} />;
  }
  return (
    <VersionsTabPanel
      key={chapterId}
      ver={ver}
      ed={ed}
      bookId={bookId}
      chapterId={chapterId}
      snapshotDraft={controller.snapshotDraft}
      onSnapshotDraftChange={controller.setSnapshotDraft}
    />
  );
}
