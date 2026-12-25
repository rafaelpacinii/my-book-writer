import type { ChapterSummary } from "@/types/chapter";
import { getChapterTypeLabel, formatChapterBadge } from "@/utils/chapterType";

export function labelChapters(chapters: ChapterSummary[]) {
  let standardIndex = 0;
  return chapters.map((chapter, index) => {
    const { badge, isStandard } = formatChapterBadge(chapter, index, standardIndex);
    if (isStandard) standardIndex++;
    const label = isStandard ? badge : getChapterTypeLabel(chapter.chapter_type, chapter.custom_type_name);
    return { chapter, label, heading: isStandard ? "Capítulo " + label : label };
  });
}
