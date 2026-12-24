# Tarefa atual — Fases 3 e 4 do Roadmap (Dias 8 a 12)

Data: 24/12/2026. Estado: implementação concluída e verificada localmente.
Branch atual: `feature/phases-3-and-4-codex-worldbuilding` (após merge dos PRs
#120 e #121 em `develop`). Sem issue remota conhecida.

## Objetivo

Concluir as Fases 3 e 4 do [plano de funcionalidades](docs/roadmap-funcionalidades.md):
- **Dia 8:** Editor de Documento Narrativo do Códice (`/codex/editor`) ligado ao campo `document` das fichas.
- **Dia 9:** Histórico de Versões para documentos do Códice (snapshots manuais e automáticos, diff palavra a palavra e restauração transacional com cópia de segurança).
- **Dia 10:** Metadados de trama nos capítulos, Quadro de Trama (*Plot Board*) em `/books/view`, vínculos Capítulo ↔ Personagens/Lugares (POV, local, aparições) e card *"Aparições no manuscrito"* em `/codex/sheet`.
- **Dia 11:** Gaveta de consulta rápida (*Quick Peek*) do Códice dentro do Editor de Capítulos (`/books/editor`) com vínculo rápido ao capítulo.
- **Dia 12:** Metas de escrita (diária + por livro, com contagem automática ao salvar capítulos, card em `/home` e indicador no editor) e Linha do Tempo do Universo/Livro (`/codex/timeline`).

## Decisões

- Duas migrations SQLite sequenciais e 100% aditivas (`20261224010000_create_codex_documents.sql` e `20261224020000_create_worldbuilding_links_goals_timeline.sql`), preservando integralmente tabelas existentes e compatibilidade de upgrade com backups legados.
- Restauração de documentos do Códice segue a mesma política transacional dos capítulos (verificação de `expected_revision`, `is_restorable` e cópia de segurança `"Antes de restaurar versão #N"` na mesma transação `BEGIN IMMEDIATE`).
- Todos os comandos IPC novos possuem espelho browser (`localStorage`) em `src/lib/codex/browserDocuments.ts` e `src/lib/worldbuilding/browser.ts` para testes Playwright e prévia web offline.
- Widgets opcionais em `/home` (`HomeWritingGoalsCard`) e `/codex/sheet` (`EntityAppearancesCard`) só renderizam quando há metas/aparições configuradas, preservando 100% dos baselines visuais existentes.

## Critérios

- [x] Campo `document` habilitado em `FieldDialog.tsx` e abrindo `/codex/editor`.
- [x] Editor focado sem sidebar de capítulos, modo paginado, revisão ou exportação, com auto-save e controle de revisão.
- [x] Histórico de versões com snapshots manuais/automáticos, diff e restauração atômica.
- [x] Quadro de Trama em `/books/view` com 4 colunas de status, POV, local, sinopse e vínculo de fichas; aparições refletidas em `/codex/sheet`.
- [x] Gaveta *Quick Peek* do Códice no Editor de Capítulos sem sair do texto.
- [x] Metas de escrita (diária e por livro) persistidas, atualizadas ao salvar capítulos e exibidas em `/home` e no editor.
- [x] Linha do Tempo em `/codex/timeline` com CRUD, vínculo de fichas do Códice e reordenação persistida.
- [x] Todos os `.tsx` ≤ 70 linhas, sem `any` explícito, 0 warnings ESLint e verificação completa aprovada.

## Escopo

native (`migrations/20261224010000_create_codex_documents.sql`,
`migrations/20261224020000_create_worldbuilding_links_goals_timeline.sql`,
`domain/codex/documents.rs`, `domain/worldbuilding.rs`,
`repositories/codex/documents.rs`, `repositories/worldbuilding_repository.rs`,
`services/codex/documents.rs`, `services/codex/tests/documents.rs`,
`services/worldbuilding_service.rs`, `services/worldbuilding_tests.rs`,
`services/chapter_version_service.rs`, `commands/codex/documents.rs`,
`commands/worldbuilding_commands.rs`, `lib.rs`),
frontend (`types/codexDocument.ts`, `types/worldbuilding.ts`,
`lib/codex/browserDocuments.ts`, `lib/worldbuilding/browser.ts`,
`lib/api/codexDocuments.ts`, `lib/api/worldbuilding.ts`, `lib/api/chapters.ts`,
`lib/api/phases34.test.ts`, `utils/codexHub.ts`, `utils/worldbuildingDisplay.ts`,
`hooks/useCodexDocumentEditor.ts`, `hooks/useBookPlotBoard.ts`,
`hooks/useEntityAppearances.ts`, `hooks/useQuickPeekCodex.ts`,
`hooks/useWritingGoals.ts`, `hooks/useUniverseTimeline.ts`,
`hooks/useTitleBarCrumbs.ts`, `routes/AppRoutes.tsx`, `routes/CodexEditorRoute.tsx`,
`routes/CodexTimelineRoute.tsx`, `components/codex/editor/*`,
`components/codex/timeline/*`, `components/codex/sheet/*`,
`components/books/detail/*`, `components/books/editor/*`,
`components/books/settings/*`, `components/settings/*`,
`components/home/*`, `components/shared/AppShell.tsx`,
`tests/e2e/phases34Worldbuilding.spec.ts`),
docs (`roadmap-funcionalidades.md`, `ROADMAP.md`, `SYSTEM_STATE.md`, `codex-tabs.md`, `TASK.md`).

## Evidências

- `python3 scripts/ai_checks.py verify --scope all`: aprovado integralmente.
  - Governance: metadados, links locais, versão `0.1.0` alinhada e **25 testes Python aprovados**.
  - Frontend: `tsc --noEmit`, `eslint src --max-warnings=0`, **114 testes Vitest (26 arquivos)**, `npm run check:ui`, `npm run build` (Vite 8) e **4 testes Node do driver** aprovados.
  - Native: `cargo fmt --check`, `cargo check --locked` e `cargo test --locked --lib` aprovados (**84 passaram, 0 falharam, 4 ignorados**).
- Playwright E2E Chromium:
  - `phases34Worldbuilding.spec.ts` + `codexStructure.spec.ts`: **9/9 aprovados**.
  - `uiVisual.spec.ts` + `codexSheet.spec.ts` + `codexCatalog.spec.ts` + `editorChrome.spec.ts`: **33/33 aprovados** sem regressão nos baselines visuais.
- `git diff --check`: aprovado.

## Limites e próximos passos

- Validação interativa no runtime desktop Windows/WebView2 (`npm run test:native` e instalador NSIS) e suíte Firefox (executada pelo CI no PR) ficam pendentes de execução no ambiente correspondente.
