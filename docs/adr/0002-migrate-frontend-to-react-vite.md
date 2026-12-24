# ADR 0002 — Migração do frontend de Next.js para React + Vite

Data: 22/12/2026. Status: aceito e implementado.

## Contexto

O frontend do My Book Writer rodava sobre Next.js 16 com `output: "export"`,
mas o aplicativo é 100% local-first dentro do WebView do Tauri v2, sem servidor
Node, SSR, API Routes ou otimização de imagens em runtime.

A auditoria identificou atritos estruturais causados pelo Next.js:
- Incompatibilidade direta com a CSP restritiva de produção do Tauri
  (`script-src 'self'` sem `'unsafe-inline'`), pois o static export do Next.js
  injeta `<script>` inline de hidratação/RSC e o layout injetava
  `preferenceBootstrap` inline.
- Overhead de build e testes: `next build --webpack` com timeout de 10 minutos
  no Playwright, `src/tests/offline-next.cjs` para bloquear telemetria/lookup de
  versão no npm, `npx next typegen` obrigatório antes de `tsc`, globs de
  `.next/` em `tsconfig.json` e 227 arquivos com `"use client"`.
- Seis wrappers artificiais (`*Content.tsx`) e `<Suspense>` extras apenas para
  satisfazer a restrição de `useSearchParams()` no static export.

## Decisão

Migrar o frontend para a stack oficialmente recomendada para Tauri v2:
- **Vite 8** (`vite`, `@vitejs/plugin-react`), alinhado ao `vitest` 5 já usado
  no projeto, servindo em `http://localhost:1420` (`strictPort: true`) e
  gerando bundle estático em `dist/` (`base: "/"`).
- **Tailwind CSS v4** via `@tailwindcss/vite`, eliminando `@tailwindcss/postcss`
  e `postcss.config.mjs`.
- **React Router v8** (`react-router`) com `BrowserRouter` e rotas declarativas
  em `src/routes/`, preservando 100% das URLs atuais (`/home`, `/library`,
  `/books/view?bookId=...`, `/codex/sheet?...`) e todos os contratos IPC.
- **Bootstrap síncrono externo** (`public/preference-bootstrap.js`) carregado
  em `<head>` via `<script src="/preference-bootstrap.js">`, eliminando
  scripts inline e mantendo zero flash de tema/sidebar sob `script-src 'self'`.
- **ESLint 10** com `@eslint/js`, `typescript-eslint`,
  `eslint-plugin-react-hooks` e `eslint-plugin-react-refresh`, removendo
  `eslint-config-next`.

## Consequências

- O bundle gerado (`dist/index.html`) não contém nenhum `<script>` inline,
  alinhando o frontend à CSP de produção do Tauri v2.
- Remoção de ~178 pacotes transitivos de `node_modules` e eliminação de
  `next.config.ts`, `next-env.d.ts`, `postcss.config.mjs`, `offline-next.cjs`,
  `next typegen` e da pasta `src/app/`.
- Três testes E2E (`uiBranding`, `uiAppearance`, `titlebar`) que bloqueavam
  `/_next/static/*.js` foram adaptados ao ciclo de vida SPA (validando `<html>`
  via `preference-bootstrap.js` antes do bundle `/assets/*.js` e renderização
  imediata após o mount).
- O servidor estático de testes (`src/tests/serve-static.mjs`) implementa SPA
  fallback para `index.html` em rotas sem extensão, espelhando o protocolo
  customizado do Tauri v2.
