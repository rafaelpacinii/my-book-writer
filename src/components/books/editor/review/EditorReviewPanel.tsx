import { ReviewDrawer } from "@/components/books/editor/review/ReviewDrawer";
import type { ReviewController } from "@/components/books/editor/review/types";

interface Props {
  rev: ReviewController;
  isOpen: boolean;
  overlay?: boolean;
  instantExit?: boolean;
  onClose: () => void;
}

export function EditorReviewPanel({ rev, isOpen, overlay = false, instantExit = false, onClose }: Props) {
  return <ReviewDrawer review={rev} isOpen={isOpen} overlay={overlay} instantExit={instantExit} onClose={onClose} />;
}
