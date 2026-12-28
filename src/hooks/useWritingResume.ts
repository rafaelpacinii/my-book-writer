import { useResource } from "@/hooks/useResource";
import { latestWritingResumeResource } from "@/lib/data/codexResources";
import { createResource } from "@/lib/data/resource";
import type { BookWritingResumeStatus } from "@/types/codex";

const emptyResume = createResource<BookWritingResumeStatus | null>(async () => null);

export function resolveResumeHref(status: BookWritingResumeStatus): {
  href: string;
  label: string;
} {
  if (status.chapter_status === "valid" && status.chapter_id) {
    return {
      href: `/books/editor?bookId=${encodeURIComponent(status.book_id)}&chapterId=${encodeURIComponent(status.chapter_id)}`,
      label: "Continuar escrevendo",
    };
  }
  if (status.chapter_status === "no_chapters") {
    return {
      href: `/books/view?bookId=${encodeURIComponent(status.book_id)}&createChapter=1`,
      label: "Criar primeiro capítulo",
    };
  }
  return {
    href: `/books/view?bookId=${encodeURIComponent(status.book_id)}&resumeNotice=missing_chapter`,
    label: "Abrir manuscrito",
  };
}

export function useWritingResume(profileId?: string | null) {
  const res = useResource(profileId ? latestWritingResumeResource(profileId) : emptyResume);
  const status = res.data;
  const target = status ? resolveResumeHref(status) : null;
  return {
    status,
    target,
    isLoading: res.isLoading,
    error: res.error,
    refresh: res.refresh,
  };
}
