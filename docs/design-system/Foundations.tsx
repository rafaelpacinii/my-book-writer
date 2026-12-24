import { useLayoutEffect, useState } from "react";

const colors = ["background", "surface", "foreground", "primary", "muted", "border",
  "control-border", "success", "warning", "danger"];

export function Foundations({ dark }: { dark: boolean }) {
  const [values, setValues] = useState<string[]>([]);
  useLayoutEffect(() => {
    const css = getComputedStyle(document.documentElement);
    setValues(colors.map(key => css.getPropertyValue("--" + key).trim().toUpperCase()));
  }, [dark]);

  return (
    <section id="base">
      <h2>01 · Identidade</h2>
      <div className="samples">
        <div>
          <p className="editorial-eyebrow">Capítulo 04 · EB Garamond</p>
          <p className="editorial-heading">A margem do rio</p>
          <p className="caption">Título editorial · 40 a 58 px conforme a janela</p>
          <p className="control-type">Revisar a última cena</p>
          <p className="caption">Inter · ações e formulários · 14 px</p>
        </div>
        <div>
          <h3>Espaçamento</h3>
          {[4, 8, 12, 16, 20, 24, 32].map(size => (
            <div key={size} className="measure">
              <code>{size} px</code>
              <span style={{ width: size }} />
            </div>
          ))}
        </div>
      </div>
      <ul className="swatches">
        {colors.map((key, i) => (
          <li key={key}>
            <div style={{ backgroundColor: "var(--" + key + ")" }} />
            <code>--{key}</code>
            <span>{values[i]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
