import type { BookFrontMatter } from "@/types/frontMatter";

export type FrontMatterPageKind =
  | "half-title"
  | "blank"
  | "title-page"
  | "copyright"
  | "dedication"
  | "epigraph"
  | "table-of-contents";

export interface FrontMatterPageItem {
  pageNumber: number;
  kind: FrontMatterPageKind;
  label: string;
}

export function buildFrontMatterPages(
  frontMatter: BookFrontMatter | null,
): FrontMatterPageItem[] {
  if (!frontMatter) return [];

  const pages: FrontMatterPageItem[] = [];
  const push = (kind: FrontMatterPageKind, label: string) => {
    pages.push({ pageNumber: pages.length + 1, kind, label });
  };

  if (frontMatter.include_half_title) {
    push("half-title", "Falsa folha de rosto");
    push("blank", "Verso em branco");
  }

  if (frontMatter.include_title_page) {
    push("title-page", "Folha de rosto");
    if (frontMatter.include_copyright_page) {
      push("copyright", "Folha de copyright");
    }
  }

  if (frontMatter.include_dedication && frontMatter.dedication_text?.trim()) {
    push("dedication", "Dedicatória");
    push("blank", "Verso em branco");
  }

  if (frontMatter.include_epigraph && frontMatter.epigraph_text?.trim()) {
    push("epigraph", "Epígrafe");
    push("blank", "Verso em branco");
  }

  if (frontMatter.include_table_of_contents) {
    push("table-of-contents", "Sumário");
    push("blank", "Verso em branco");
  }

  return pages;
}

