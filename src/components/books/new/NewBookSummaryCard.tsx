import { CoverPreview } from "@/components/books/new/CoverPreview";
import { useMeasurementUnit } from "@/hooks/useMeasurementUnit";
import { buildBookSummaryRows } from "@/utils/preparationScope";
import type { useNewBookForm } from "@/hooks/useNewBookForm";

export function NewBookSummaryCard({ form }: { form: ReturnType<typeof useNewBookForm> }) {
  const { unit } = useMeasurementUnit();
  const seriesName = form.seriesData.series.find((s) => s.id === form.seriesId)?.name ?? null;
  const universeName = form.universeData.universes.find((u) => u.id === form.universeId)?.name ?? null;
  const rows = buildBookSummaryRows({
    seriesName,
    universeName,
    format: form.formats.find((f) => f.id === form.formatId),
    font: form.fonts.find((f) => f.id === form.fontId),
    unit,
    fontSize: form.fontSize,
    lineHeight: form.lineHeight,
    marginsMm: [form.marginMm, form.marginMm, form.marginMm, form.marginMm],
  });

  return (
    <aside className="min-w-0 rounded-xl border border-border bg-surface p-6 lg:sticky lg:top-6 lg:col-span-5">
      <CoverPreview coverUrl={form.coverUrl} onCoverChange={form.setCoverUrl} />
      <div className="mt-5 border-t border-border pt-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Resumo inicial da obra</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted">{row.label}</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
