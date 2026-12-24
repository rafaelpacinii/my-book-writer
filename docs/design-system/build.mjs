// Run from the repository root. Keep the standalone preview outside the app bundle.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "vite";

const input = resolve("docs/design-system/index.html");
const result = await build({
  build: {
    write: false,
    copyPublicDir: false,
    rolldownOptions: { input },
  },
});
const files = (Array.isArray(result) ? result : [result]).flatMap(bundle => bundle.output);
const scripts = files.filter(file => file.type === "chunk");
const sheets = files.filter(file => file.fileName.endsWith(".css"));
if (scripts.length !== 1 || sheets.length !== 1) throw new Error("Confira a divisão dos arquivos do catálogo.");

let css = sheets[0].source.replace(/@font-face\s*\{[^}]*\}/g, rule =>
  /\/fonts\/(inter|eb-garamond)\//.test(rule) ? rule : "");
for (const [, path] of css.matchAll(/url\(["']?(\/fonts\/[\w/-]+\.ttf)["']?\)/g)) {
  const font = await readFile(resolve("public" + path));
  css = css.replaceAll(path, "data:font/ttf;base64," + font.toString("base64"));
}
const html = (await readFile(input, "utf8"))
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace('<script type="module" src="./Catalog.tsx"></script>',
    () => '<script type="module">' + scripts[0].code.replace(/<\/script/gi, "<\\/script") + "</script>");
await mkdir("docs/testes", { recursive: true });
await writeFile("docs/testes/catalogo-editorial.html", html);
