import { describe, expect, it } from "vitest";
import { buildBookSummaryRows, getFrontMatterSummaryPages } from "@/utils/preparationScope";
import type { SaveFrontMatterInput } from "@/types/frontMatter";

const baseFm: SaveFrontMatterInput = {
  book_id: "book-1",
  include_half_title: true,
  include_title_page: false,
  include_copyright_page: true,
  include_dedication: true,
  include_epigraph: false,
  include_table_of_contents: true,
  subtitle: "",
  publisher: "",
  edition: "1ª edição",
  publication_year: 2026,
  publication_city: "",
  copyright_text: "",
  isbn_print: "",
  isbn_digital: "",
  cataloging_data: "",
  cover_designer: "",
  proofreader: "",
  layout_designer: "",
  dedication_text: "",
  epigraph_text: "",
  epigraph_author: "",
};

describe("preparationScope", () => {
  it("builds uniform and per-side margin summaries cleanly", () => {
    const uniform = buildBookSummaryRows({
      seriesName: "Trilogia do Vento",
      universeName: "Aurora",
      format: { id: "f1", name: "14 × 21 cm (Padrão BR)", width_um: 140000, height_um: 210000, market: "BR", is_active: true },
      font: { id: "fn1", name: "Merriweather", family_name: "Merriweather", manifest_path: "", is_active: true },
      unit: "cm",
      fontSize: 11,
      lineHeight: 1.4,
      marginsMm: [20, 20, 20, 20],
    });
    expect(uniform[0].value).toBe("Trilogia do Vento · Aurora");
    expect(uniform[3].value).toBe("2 cm (todas)");

    const mixed = buildBookSummaryRows({
      unit: "cm",
      fontSize: 12,
      lineHeight: 1.5,
      marginsMm: [25, 20, 20, 15],
    });
    expect(mixed[0].value).toBe("Livro avulso");
    expect(mixed[3].value).toContain("2,5 / 2 / 1,5 / 2 cm");
  });

  it("flags copyright dependency when title page is disabled and dedication pending when empty", () => {
    const pages = getFrontMatterSummaryPages(baseFm);
    expect(pages.find((p) => p.label === "Copyright e créditos")?.state).toBe("blocked");
    expect(pages.find((p) => p.label === "Dedicatória")?.state).toBe("pending");
    expect(pages.find((p) => p.label === "Sumário")?.state).toBe("included");
  });
});
