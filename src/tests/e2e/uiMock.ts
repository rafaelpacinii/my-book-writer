import type { Page } from "@playwright/test";
import { book, chapter, format, font } from "@/tests/fixtures/book";
import type { Book } from "@/types/book";

export async function mockUI(page: Page, options: { delay?: number; failBooks?: number; cover?: string; empty?: boolean; failCover?: number; books?: Book[] } = {}) {
  await page.addInitScript(({ book, chapter, format, font, options }) => {
    const runtime = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown> };
      uiCalls: Record<string, number>;
      uiFailBooks: number;
      uiFailCover: number;
      uiCover: string | undefined;
      uiBooks: typeof book[];
    };
    runtime.uiCalls = {};
    let profile = { id: book.profile_id, display_name: "Helena Duarte" };
    runtime.uiFailCover = options.failCover ?? 0;
    runtime.uiCover = options.cover;
    runtime.uiFailBooks = options.failBooks ?? 0;
    runtime.uiBooks = options.books ?? (options.empty ? [] : [{ ...book, card_image_asset_id: options.cover ? "cover-1" : null }]);
    runtime.__TAURI_INTERNALS__ = {
      invoke: async (command, args) => {
        runtime.uiCalls[command] = (runtime.uiCalls[command] ?? 0) + 1;
        if (options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay));
        switch (command) {
          case "get_profile": return profile;
          case "update_profile":
            profile = { ...profile, display_name: String(args?.displayName) };
            return profile;
          case "list_series": return [];
          case "list_universes": return [];
          case "list_books":
            if (runtime.uiFailBooks-- > 0) throw new Error("Não foi possível carregar seus livros.");
            return runtime.uiBooks;
          case "get_book_by_id": return runtime.uiBooks.find((item) => item.id === args?.id) ?? null;
          case "list_chapters": return [chapter].filter((item) => item.book_id === args?.bookId);
          case "get_chapter_by_id": return args?.id === chapter.id ? chapter : null;
          case "list_review_comments": return [];
          case "get_review_progress": return null;
          case "list_chapter_versions": return [];
          case "list_book_plot_metadata": return [];
          case "list_entity_appearances": return [];
          case "list_timeline_events": return [];
          case "list_codex_contexts": return [];
          case "list_codex_entities": return [];
          case "list_codex_entity_types": return [];
          case "list_recent_codex_views": return [];
          case "list_contextual_codex_entities": {
            const input = (args?.input as { scope?: { book_id?: string }; coverage_kind?: string; coverage_id?: string } | undefined) ?? {};
            const bid = input.scope?.book_id ?? book.id;
            return {
              owner: { profile_id: profile.id, book_id: bid, series_id: null, universe_id: null, is_archived: false },
              coverage_kind: input.coverage_kind ?? "book",
              coverage_id: input.coverage_id ?? bid,
              total_count: 0,
              items: [],
            };
          }
          case "resolve_codex_scope": return {
            profile_id: book.profile_id,
            book_id: (args?.scope as { book_id?: string } | undefined)?.book_id ?? book.id,
            universe_id: null,
            is_archived: false,
          };
          case "get_writing_goals_summary": return {
            profile_id: book.profile_id,
            daily_word_goal: 0,
            today_words: 0,
            book_id: (args?.bookId as string | null) ?? null,
            book_word_goal: 0,
            book_total_words: 0,
          };
          case "list_book_formats": return [{ ...format, id: book.format_id }];
          case "list_font_presets": return [{ ...font, id: book.font_preset_id }];
          case "get_database_stats": return {
            db_path: "C:/ui-tests/books.sqlite", file_size_bytes: 1024,
            books_count: runtime.uiBooks.length, chapters_count: 1, versions_count: 0,
          };
          case "list_image_assets": return [{ id: runtime.uiBooks.find((item) => item.id === args?.bookId)?.card_image_asset_id, storage_key: "covers/test.png" }];
          case "read_image_data_url": return runtime.uiCover;
          case "import_image_asset": {
            if (runtime.uiFailCover-- > 0) throw new Error("Não foi possível salvar a imagem.");
            runtime.uiCover = (args?.input as { data_base64: string }).data_base64;
            return { id: "cover-new", storage_key: "covers/new.png" };
          }
          case "set_book_card_image":
            runtime.uiBooks = runtime.uiBooks.map((item) => item.id === args?.bookId
              ? { ...item, card_image_asset_id: args.assetId as string | null } : item);
            return;
          case "update_book": {
            const updated = { ...runtime.uiBooks.find((item) => item.id === args?.id)!, ...args?.input as object };
            runtime.uiBooks = runtime.uiBooks.map((item) => item.id === updated.id ? updated : item);
            return updated;
          }
          case "create_book": {
            const created = { ...book, ...args?.input as object, id: "new-ui-book", updated_at: "2026-10-22" };
            runtime.uiBooks = [...runtime.uiBooks, created];
            return created;
          }
          case "import_database_backup":
            runtime.uiBooks = [{ ...book, title: "Livro restaurado" }];
            return {
              books_count: 1,
              chapters_count: 0,
              assets_restored: 0,
              missing_assets: 0,
              emergency_backup_path: "/tmp/pre-restore-mock.mbwbackup",
            };
          case "get_latest_writing_resume": {
            const latest = [...runtime.uiBooks].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
            if (!latest) return null;
            const hasChapter = chapter.book_id === latest.id;
            return {
              resume: null,
              book_id: latest.id,
              book_title: latest.title,
              book_updated_at: latest.updated_at,
              book_word_count: 0,
              chapter_id: hasChapter ? chapter.id : null,
              chapter_title: hasChapter ? chapter.title : null,
              chapter_status: hasChapter ? "valid" : "no_chapters",
              fallback_chapter_id: null,
            };
          }
          case "record_book_writing_resume": return null;
          case "get_codex_panel_preferences": return {
            profile_id: profile.id,
            is_open_by_default: false,
            panel_width: 340,
            density: "compact",
            shortcut: "Mod+Shift+K",
            secondary_fields_by_type: {},
            updated_at: "2026-10-22T00:00:00Z",
          };
          case "save_codex_panel_preferences": {
            const input = (args?.input as Record<string, unknown> | undefined) ?? {};
            return {
              profile_id: profile.id,
              is_open_by_default: Boolean(input.is_open_by_default ?? false),
              panel_width: Number(input.panel_width ?? 340),
              density: input.density === "editorial" ? "editorial" : "compact",
              shortcut: typeof input.shortcut === "string" ? input.shortcut : "Mod+Shift+K",
              secondary_fields_by_type: {},
              updated_at: "2026-10-22T00:00:00Z",
            };
          }
          case "resolve_codex_context_tree": {
            const scope = (args?.scope as { book_id?: string | null; series_id?: string | null; universe_id?: string | null } | undefined) ?? {};
            const targetBook = runtime.uiBooks.find((item) => item.id === scope.book_id) ?? runtime.uiBooks[0] ?? book;
            return {
              opened_project: { kind: "book", id: targetBook.id, name: targetBook.title, is_archived: false },
              owner: { profile_id: profile.id, book_id: targetBook.id, series_id: null, universe_id: null, is_archived: false },
              owner_label: targetBook.title,
              default_coverage: { kind: "book", id: targetBook.id, label: targetBook.title },
              active_chapter: null,
              root: { kind: "book", id: targetBook.id, name: targetBook.title, entity_count: 0, series_volume: null, is_archived: false, children: [] },
            };
          }
          case "export_database_backup": return null;
          default: throw new Error(`Comando inesperado no teste: ${command}`);
        }
      },
    };
  }, { book, chapter, format, font, options });
}
