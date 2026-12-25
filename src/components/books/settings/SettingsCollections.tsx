import { Orbit } from "lucide-react";
import { BookSeriesSelect } from "@/components/shared/BookSeriesSelect";
import { Select } from "@/components/ui/Select";
import type { useBookSettings } from "@/components/books/settings/useBookSettings";

export function SettingsCollections({ settings: s }: { settings: ReturnType<typeof useBookSettings> }) {
  const unavailable = Boolean(s.universeId && !s.universeData.universes.some((item) => item.id === s.universeId));
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <BookSeriesSelect series={s.seriesData.series} value={s.seriesId} onChange={s.setSeriesId}
        isLoading={s.seriesData.isLoading} error={s.seriesData.error} disabled={s.isSubmitting}
        onRetry={() => { void s.seriesData.refreshSeries(); }} />
      <Select label="Universo" icon={Orbit} value={s.universeId} disabled={s.isSubmitting || s.isUniverseInherited}
        onChange={(event) => s.setUniverseId(event.target.value)}
        hint={s.isUniverseInherited ? "Este livro acompanha o universo da série selecionada." : "Opcional. Compartilhe um mundo com outros livros e séries."}>
        <option value="">Sem universo</option>
        {unavailable && <option value={s.universeId}>Universo indisponível</option>}
        {s.universeData.universes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </Select>
    </div>
  );
}
