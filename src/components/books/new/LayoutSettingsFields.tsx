import type { RefObject } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { BookMarginInput } from "@/components/shared/BookMarginInput";
import { useMeasurementUnit } from "@/hooks/useMeasurementUnit";
import { formatMeasurement } from "@/utils/bookMeasurements";

interface Props {
  isOpen: boolean;
  onToggle: () => void;
  fontSizeRef?: RefObject<HTMLInputElement | null>;
  fontSize: number;
  setFontSize: (v: number) => void;
  lineHeight: number;
  setLineHeight: (v: number) => void;
  marginMm: number;
  setMarginMm: (v: number) => void;
}

export function LayoutSettingsFields(props: Props) {
  const { isOpen, onToggle, fontSizeRef, fontSize, setFontSize, lineHeight, setLineHeight, marginMm, setMarginMm } = props;
  const { unit } = useMeasurementUnit();
  const marginText = `${formatMeasurement(marginMm * 1000, unit)} ${unit}`;

  return (
    <div className="rounded-lg border border-border bg-surface-elevated/40 px-3.5 py-2.5">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-2 py-1 text-left text-xs font-bold text-foreground transition-colors hover:text-primary"
      >
        <span>Diagramação · {fontSize} pt · entrelinha {lineHeight} · margens {marginText}</span>
        {isOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
      </button>

      {isOpen && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-3">
          <Input ref={fontSizeRef} label="Tamanho da fonte (pt)" type="number" step="0.5" min="8" max="32"
            value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
          <Input label="Entrelinha" type="number" step="0.1" min="1" max="3"
            value={lineHeight} onChange={(e) => setLineHeight(Number(e.target.value))} />
          <BookMarginInput label="Margens padrão" valueMm={marginMm} onChange={setMarginMm} />
        </div>
      )}
    </div>
  );
}
