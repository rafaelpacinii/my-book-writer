import { ThemePreferencesCard } from "@/components/settings/ThemePreferencesCard";
import { WritingGoalsSettingsCard } from "@/components/settings/WritingGoalsSettingsCard";
import { SettingsScopeGuide } from "@/components/settings/SettingsScopeGuide";
import type { EditorPreferences } from "@/types/settings";

interface Props {
  preferences: EditorPreferences;
  onToggleAutosave: (enabled: boolean) => void;
  onIntervalChange: (intervalMs: number) => void;
}

const INTERVAL_OPTIONS = [
  { value: 800, label: "Rápido (800ms)" },
  { value: 1200, label: "Padrão (1.2s)" },
  { value: 2000, label: "Moderado (2s)" },
  { value: 5000, label: "Econômico (5s)" },
];

export function EditorPreferencesSection({ preferences, onToggleAutosave, onIntervalChange }: Props) {
  return (
    <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-8">
        <ThemePreferencesCard />
        <WritingGoalsSettingsCard />
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Salvamento Automático (Autosave)</h3>
              <p className="text-xs text-muted">Grava edições no editor sem interromper a escrita.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Este dispositivo · aplica na hora
              </span>
              <input aria-label="Salvamento automático" type="checkbox" checked={preferences.autosaveEnabled}
                onChange={(e) => onToggleAutosave(e.target.checked)}
                className="h-4 w-4 cursor-pointer rounded text-primary accent-primary" />
            </div>
          </div>

          {preferences.autosaveEnabled && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="text-xs font-bold text-foreground">Frequência de salvamento:</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {INTERVAL_OPTIONS.map((opt) => (
                  <button key={opt.value} type="button" aria-pressed={preferences.autosaveIntervalMs === opt.value}
                    onClick={() => onIntervalChange(opt.value)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-xs font-medium transition-colors duration-150 ${
                      preferences.autosaveIntervalMs === opt.value
                        ? "border-primary bg-primary-soft font-bold text-primary"
                        : "border-border bg-surface text-muted hover:bg-surface-elevated hover:text-foreground"
                    }`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="lg:col-span-4"><SettingsScopeGuide /></div>
    </div>
  );
}

