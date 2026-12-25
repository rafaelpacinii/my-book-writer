import { formatBookFormat, formatMeasurement, type MeasurementUnit } from "@/utils/bookMeasurements";
import type { BookFormat, FontPreset } from "@/types/catalog";
import type { SaveFrontMatterInput } from "@/types/frontMatter";

export type PreferenceScope = "device" | "profile" | "book" | "output";

export interface ScopeDescriptor {
  scope: PreferenceScope;
  badge: string;
  tone: "primary" | "neutral";
}

export const SCOPE_BADGES: Record<string, ScopeDescriptor> = {
  deviceImmediate: { scope: "device", badge: "Este dispositivo · aplica na hora", tone: "neutral" },
  deviceDatabase: { scope: "device", badge: "Banco local · este dispositivo", tone: "neutral" },
  profileExplicit: { scope: "profile", badge: "Este perfil · salva ao confirmar", tone: "primary" },
  bookExplicit: { scope: "book", badge: "Esta obra · salva ao confirmar", tone: "primary" },
  bookOwnAction: { scope: "book", badge: "Esta obra · ação própria", tone: "primary" },
  newBookExplicit: { scope: "book", badge: "Nova obra · salva ao criar", tone: "primary" },
  outputExplicit: { scope: "output", badge: "Apenas esta saída", tone: "primary" },
};

export interface BookSummaryRow {
  label: string;
  value: string;
}

export function buildBookSummaryRows(input: {
  seriesName?: string | null;
  universeName?: string | null;
  format?: BookFormat;
  font?: FontPreset;
  unit: MeasurementUnit;
  fontSize: number;
  lineHeight: number;
  marginsMm: [number, number, number, number];
}): BookSummaryRow[] {
  const collection = [input.seriesName, input.universeName].filter(Boolean).join(" · ") || "Livro avulso";
  const formatLabel = input.format ? formatBookFormat(input.format, input.unit) : "—";
  const fontLabel = input.font ? `${input.font.name} · ${input.fontSize} pt · ${input.lineHeight}` : `${input.fontSize} pt`;
  const [top, right, bottom, left] = input.marginsMm;
  const allEqual = top === right && right === bottom && bottom === left;
  const marginLabel = allEqual
    ? `${formatMeasurement(top * 1000, input.unit)} ${input.unit} (todas)`
    : `${formatMeasurement(top * 1000, input.unit)} / ${formatMeasurement(bottom * 1000, input.unit)} / ${formatMeasurement(left * 1000, input.unit)} / ${formatMeasurement(right * 1000, input.unit)} ${input.unit}`;
  return [
    { label: "Coleção", value: collection },
    { label: "Formato", value: formatLabel },
    { label: "Tipografia", value: fontLabel },
    { label: "Margens", value: marginLabel },
  ];
}

export interface FrontMatterPageStatus {
  label: string;
  state: "included" | "pending" | "blocked" | "excluded";
  stateText: string;
}

export function getFrontMatterSummaryPages(form: SaveFrontMatterInput): FrontMatterPageStatus[] {
  const copyrightBlocked = form.include_copyright_page && !form.include_title_page;
  const dedicationPending = form.include_dedication && !form.dedication_text?.trim();
  const epigraphPending = form.include_epigraph && !form.epigraph_text?.trim();
  return [
    {
      label: "Falsa folha",
      state: form.include_half_title ? "included" : "excluded",
      stateText: form.include_half_title ? "Incluída" : "Não incluída",
    },
    {
      label: "Folha de rosto",
      state: form.include_title_page ? "included" : "excluded",
      stateText: form.include_title_page ? "Incluída" : "Não incluída",
    },
    {
      label: "Copyright e créditos",
      state: copyrightBlocked ? "blocked" : form.include_copyright_page ? "included" : "excluded",
      stateText: copyrightBlocked ? "Requer Folha de rosto" : form.include_copyright_page ? "Incluída" : "Não incluída",
    },
    {
      label: "Dedicatória",
      state: dedicationPending ? "pending" : form.include_dedication ? "included" : "excluded",
      stateText: dedicationPending ? "Texto pendente" : form.include_dedication ? "Incluída" : "Não incluída",
    },
    {
      label: "Epígrafe",
      state: epigraphPending ? "pending" : form.include_epigraph ? "included" : "excluded",
      stateText: epigraphPending ? "Texto pendente" : form.include_epigraph ? "Incluída" : "Não incluída",
    },
    {
      label: "Sumário",
      state: form.include_table_of_contents ? "included" : "excluded",
      stateText: form.include_table_of_contents ? "Incluída" : "Não incluída",
    },
  ];
}
