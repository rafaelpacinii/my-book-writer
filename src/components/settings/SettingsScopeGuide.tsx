export function SettingsScopeGuide() {
  const items = [
    { label: "Tema, unidade e autosave", scope: "Este dispositivo" },
    { label: "Nome do escritor e meta diária", scope: "Este perfil" },
    { label: "Formato, fonte, capa e meta da obra", scope: "Cada livro" },
    { label: "Backup e restauração SQLite", scope: "Banco local" },
  ];

  return (
    <aside className="rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-6">
      <h2 className="text-sm font-bold text-foreground">Alcance das preferências</h2>
      <p className="mt-1 text-xs text-muted">
        Cada bloco indica se a mudança vale imediatamente ou ao salvar.
      </p>
      <ul className="mt-4 divide-y divide-border text-xs">
        {items.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="text-foreground">{item.label}</span>
            <span className="shrink-0 rounded-full bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-muted">
              {item.scope}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
