import { BookSectionCard } from "@/components/books/shared/BookSectionPage";
import { CoverPreview } from "@/components/books/new/CoverPreview";
import { useMeasurementUnit } from "@/hooks/useMeasurementUnit";
import { buildBookSummaryRows } from "@/utils/preparationScope";
import type { useBookSettings } from "@/components/books/settings/useBookSettings";

export function SettingsSummaryCard({ settings: s }: { settings: ReturnType<typeof useBookSettings> }) {
  const { unit } = useMeasurementUnit();
  const seriesName = s.seriesData.series.find((item) => item.id === s.seriesId)?.name ?? null;
  const universeName = s.universeData.universes.find((item) => item.id === s.universeId)?.name ?? null;
  const rows = buildBookSummaryRows({
    seriesName,
    universeName,
    format: s.formats.find((item) => item.id === s.formatId),
    font: s.fonts.find((item) => item.id === s.fontId),
    unit,
    fontSize: s.fontSize,
    lineHeight: s.lineHeight,
    marginsMm: [s.marginTopMm, s.marginRightMm, s.marginBottomMm, s.marginLeftMm],
  });

  return (
    <BookSectionCard className="lg:sticky lg:top-6 lg:col-span-5">
      <CoverPreview coverUrl={s.coverUrl} onCoverChange={s.setCoverUrl} />
      <div className="mt-5 border-t border-border pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Resumo desta obra</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted">{row.label}</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </BookSectionCard>
  );
}
