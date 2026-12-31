import { Navigate, Route, Routes } from "react-router";
import { Main as EntryMain } from "@/components/entry/Main";
import { Main as AuthMain } from "@/components/auth/Main";
import { Main as HomeMain } from "@/components/home/Main";
import { Main as LibraryMain } from "@/components/library/Main";
import { Main as SettingsMain } from "@/components/settings/Main";
import { Main as NewBookMain } from "@/components/books/new/Main";
import { Main as CodexMain } from "@/components/codex/Main";
import { Main as CodexSheetMain } from "@/components/codex/sheet/Main";
import { Main as CodexNewSheetMain } from "@/components/codex/create/Main";
import { WorkspaceLayout } from "@/routes/WorkspaceLayout";
import { CodexLayout } from "@/routes/CodexLayout";
import { CodexEditorRoute } from "@/routes/CodexEditorRoute";
import { CodexTimelineRoute } from "@/routes/CodexTimelineRoute";
import {
  BookEditorRoute,
  BookExportRoute,
  BookFrontMatterRoute,
  BookPreviewRoute,
  BookSettingsRoute,
  BookVersionsRoute,
  BookViewRoute,
} from "@/routes/BookRouteViews";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<EntryMain />} />
      <Route path="/auth" element={<AuthMain />} />
      <Route element={<WorkspaceLayout />}>
        <Route path="/home" element={<HomeMain />} />
        <Route path="/library" element={<LibraryMain />} />
        <Route path="/settings" element={<SettingsMain />} />
        <Route path="/books/new" element={<NewBookMain />} />
        <Route path="/books/view" element={<BookViewRoute />} />
        <Route path="/books/editor" element={<BookEditorRoute />} />
        <Route path="/books/export" element={<BookExportRoute />} />
        <Route path="/books/front-matter" element={<BookFrontMatterRoute />} />
        <Route path="/books/preview" element={<BookPreviewRoute />} />
        <Route path="/books/settings" element={<BookSettingsRoute />} />
        <Route path="/books/versions" element={<BookVersionsRoute />} />
        <Route element={<CodexLayout />}>
          <Route path="/codex" element={<CodexMain />} />
          <Route path="/codex/new" element={<CodexNewSheetMain />} />
          <Route path="/codex/sheet" element={<CodexSheetMain />} />
          <Route path="/codex/timeline" element={<CodexTimelineRoute />} />
        </Route>
        <Route path="/codex/editor" element={<CodexEditorRoute />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
