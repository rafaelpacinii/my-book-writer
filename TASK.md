# Tarefa atual — migração do frontend de Next.js 16 para React 19 + Vite 8

Data: 22/12/2026. Estado: implementação concluída e verificada localmente.
Branch atual: `refactor/migrate-nextjs-to-react-vite` (criada a partir de
`fix/p1-backup-and-desktop-security`, commit `b175f46`). Sem issue remota conhecida.

A tarefa anterior (dívidas técnicas P1: backup `.mbwbackup` e segurança desktop)
foi verificada integralmente e commitada em `fix/p1-backup-and-desktop-security`
(`b175f46`).

## Objetivo

Eliminar o Next.js 16 (`output: "export"`) do frontend do My Book Writer e migrar
para a stack oficialmente recomendada para Tauri v2:
- **Vite 8** (`vite@^8.4.5`, `@vitejs/plugin-react@^6.4.0`), alinhado ao `vitest` 5.
- **Tailwind CSS v4** via `@tailwindcss/vite@^4.3.5` (removendo `@tailwindcss/postcss` e `postcss.config.mjs`).
- **React Router v8** (`react-router@^8.5.5`) com `BrowserRouter` preservando 100% das URLs atuais (`/home`, `/library`, `/books/*`, `/codex/*`).
- **ESLint 10** com `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` e `globals`.
- Compatibilidade total com a CSP restritiva de produção do Tauri (`script-src 'self'`), sem nenhum `<script>` inline em `dist/index.html`.

## Decisões

- Autorizada pelo usuário após auditoria e plano formal (decisão durável registrada em [ADR 0002](docs/adr/0002-migrate-frontend-to-react-vite.md)).
- `BrowserRouter` com `base: "/"` em `vite.config.ts`, `devUrl: "http://localhost:1420"` (`strictPort: true`) e `frontendDist: "../dist"` em `src-tauri/tauri.conf.json`.
- `preferenceBootstrap` externalizado para `public/preference-bootstrap.js` carregado sincronamente em `index.html`, mantendo zero flash de tema/sidebar sob `script-src 'self'`.
- URLs com query params preservadas (`/books/view?bookId=...`, `/codex/sheet?...`) para compatibilidade integral com E2E e teste nativo Windows (`ui.windows.mjs`).
- Os 3 testes E2E que bloqueavam `/_next/static/.*\.js` (`uiBranding`, `uiAppearance`, `titlebar`) foram adaptados para validar atributos síncronos de `<html>` pré-bundle (`/assets/.*\.js`) e renderização imediata pós-mount.
- `exportAudit.spec.ts` ajustado para disparar `PopStateEvent("popstate")` após `window.history.pushState` externo (sem depender do monkey-patch do Next.js).

## Critérios

- [x] Zero dependências ou imports de `next/*`, `eslint-config-next`, `@tailwindcss/postcss` ou diretivas `"use client"` em `src/`.
- [x] `dist/index.html` sem nenhum `<script>` inline (100% compatível com `script-src 'self'`).
- [x] Todos os arquivos `.tsx` ≤ 70 linhas, sem `any` explícito e rotas em `src/routes/` apenas compositivas (`npm run check:ui`).
- [x] Servidor estático (`src/tests/serve-static.mjs`) com SPA fallback fiel ao protocolo customizado do Tauri v2.
- [x] Governança, `ci_scope.py`, `.agents/project.toml`, `AGENTS.md`, `src/AGENTS.md`, `mbw-frontend` e docs atualizados.
- [x] Verificação completa (`ai_checks.py verify --scope all`) e suíte E2E Chromium (274 testes) aprovadas.

## Escopo

frontend (`index.html`, `vite.config.ts`, `public/preference-bootstrap.js`,
`src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`, `src/styles/globals.css`,
`src/routes/*`, remoção de `src/app/`, migração de `src/components/`, `src/hooks/`,
`src/lib/`, `src/utils/`), tooling/config (`package.json`, `package-lock.json`,
`tsconfig.json`, `eslint.config.mjs`, `playwright.config.ts`, `.gitignore`,
remoção de `next.config.ts`, `next-env.d.ts`, `postcss.config.mjs`,
`src/tests/offline-next.cjs`), tests (`src/tests/run-static.mjs`,
`src/tests/serve-static.mjs`, `src/tests/check-ui.mjs`, `src/tests/e2e/*`),
native config (`src-tauri/tauri.conf.json`), CI/governance/docs (`.agents/project.toml`,
`.agents/skills/mbw-frontend/SKILL.md`, `scripts/ci_scope.py`, `scripts/test_ci_scope.py`,
`.github/workflows/verify.yml`, `.github/dependabot.yml`, `AGENTS.md`, `src/AGENTS.md`,
`CONTRIBUTING.md`, `docs/README.md`, `docs/SYSTEM_STATE.md`, `docs/development/ci-cd.md`,
`docs/adr/0002-migrate-frontend-to-react-vite.md`, `src/tests/README.md`).

## Evidências

- `python3 scripts/ai_checks.py verify --scope all`: aprovado integralmente.
  - Governance: metadados, links locais, versão `0.1.0` alinhada e **25 testes Python aprovados**.
  - Frontend: `tsc --noEmit`, `eslint src --max-warnings=0`, **112 testes Vitest (25 arquivos)**, `npm run check:ui`, `npm run build` (Vite 8) e **4 testes Node do driver** aprovados.
  - Native: `cargo fmt --check`, `cargo check --locked` e `cargo test --locked --lib` aprovados (**81 passaram, 0 falharam, 4 ignorados** — incluindo `desktop_security_config_enforces_csp_and_least_privilege`).
- Playwright E2E (Chromium) contra o bundle estático Vite (`dist-e2e`):
  - **271/274** na rodada paralela (`--workers=4`) + **21/21** na reexecução com `workers: 1` de `caretNavigation.spec.ts` e `exportAudit.spec.ts` → **todos os 274 testes Chromium aprovados**, incluindo snapshots visuais sem alterações de baseline.
- `dist/index.html` inspecionado: apenas `<script src="/preference-bootstrap.js">` e `<script type="module" crossorigin src="/assets/index-*.js">`, zero scripts inline.
- `git diff --check`: aprovado.

## Limites e próximos passos

- Suíte Firefox do Playwright (`--project=firefox`) não foi executada nesta máquina (o binário Firefox do cache foi limpo ao atualizar Playwright; o CI executa Chromium + Firefox).
- Homologação no runtime desktop nativo (`npm run tauri dev` / `npm run tauri build` + `ui.windows.mjs` no WebView2/Windows) ainda precisa ser executada no ambiente desktop.
