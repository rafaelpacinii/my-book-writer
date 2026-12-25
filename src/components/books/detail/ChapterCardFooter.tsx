import React from "react";
import { ChapterReviewBadges } from "@/components/books/detail/ChapterReviewBadges";
import type { useChapterReviewStatus } from "@/hooks/useChapterReviewStatus";
import { formatLastEdited } from "@/utils/format";

interface Props {
  updatedAt: string;
  review: ReturnType<typeof useChapterReviewStatus>;
}

export function ChapterCardFooter({
  updatedAt,
  review,
}: Props) {
  return (
    <div className="border-t border-border pt-2.5 mt-3.5 flex flex-wrap items-center justify-between gap-2">
      <p title={formatLastEdited(updatedAt)} className="text-xs text-muted truncate">
        Editado {formatLastEdited(updatedAt).split(",")[0]}
      </p>

      <ChapterReviewBadges review={review} />
    </div>
  );
}

