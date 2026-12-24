import { useSearchParams } from "react-router";
import { Main as BookDetailMain } from "@/components/books/detail/Main";
import { Main as EditorMain } from "@/components/books/editor/Main";
import { Main as FrontMatterMain } from "@/components/books/frontMatter/Main";
import { Main as PreviewMain } from "@/components/books/preview/Main";
import { Main as BookSettingsMain } from "@/components/books/settings/Main";
import { Main as VersionsMain } from "@/components/books/versions/Main";
import { ExportContent } from "@/components/books/export/ExportContent";

export function BookViewRoute() {
  const [params] = useSearchParams();
  return <BookDetailMain bookId={params.get("bookId") || params.get("id") || ""} />;
}

export function BookEditorRoute() {
  const [params] = useSearchParams();
  return <EditorMain bookId={params.get("bookId") || ""} chapterId={params.get("chapterId") || ""} />;
}

export function BookFrontMatterRoute() {
  const [params] = useSearchParams();
  return <FrontMatterMain bookId={params.get("bookId") || params.get("id") || ""} />;
}

export function BookPreviewRoute() {
  const [params] = useSearchParams();
  return <PreviewMain bookId={params.get("bookId") ?? ""} chapterId={params.get("chapterId") ?? ""} />;
}

export function BookSettingsRoute() {
  const [params] = useSearchParams();
  return <BookSettingsMain bookId={params.get("bookId") || params.get("id") || ""} />;
}

export function BookVersionsRoute() {
  const [params] = useSearchParams();
  return (
    <VersionsMain
      bookId={params.get("bookId") || ""}
      chapterId={params.get("chapterId") || ""}
      initialVersionId={params.get("versionId") || undefined}
    />
  );
}

export function BookExportRoute() {
  return <ExportContent />;
}
