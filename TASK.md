# Ciclo de UX 2 · Fase 14 · Criação completa, rascunho e leitura (C04)

**31/12/2026 · Antigravity · Branch `feature/worldbuilding-14-sheets` sobre `develop` (`4b546c3`, após merge da PR #155 / Fase 19.1 C05).** Ficha: `docs/ux/ciclo-2/14-fichas.md` · Contratos: `docs/ux/ciclo-2/contratos.md`.

## Entrega e contrato C04

- **Persistência nativa SQLite/Rust (`C04`):** migração `src-tauri/migrations/20261231020000_codex_sheet_drafts_c04.sql` (`codex_sheet_drafts` com FK para `book_series`, `CHECK` de escopo exclusivo e índice `idx_codex_sheet_drafts_owner`), camadas `domain`/`repositories`/`services`/`commands` (`drafts.rs`), 5 comandos Tauri registrados em `src-tauri/src/lib.rs` (`list_codex_drafts`, `get_codex_draft`, `save_codex_draft`, `discard_codex_draft`, `complete_codex_draft`). Conclusão atômica (`BEGIN IMMEDIATE`), idempotente via `completed_entity_id`, validação estrita de campos obrigatórios (aceita `0` em escalas, rejeita texto só com espaços) e promoção de ativos C05 `staging → active` com rollback de arquivo em falha de banco.
- **Cliente, validação e motor de navegador:** `src/types/codexDraft.ts`, `src/utils/codexDraftValidation.ts` (+ `analyzeTemplateSwitch` e testes), `src/lib/api/codexDrafts.ts` (+ testes) e `src/lib/codex/drafts.ts` (armazenamento local `my_book_writer_codex_drafts_v1` integrado ao C05).
- **Área de trabalho `/codex/new` (6 passos):** `src/routes/AppRoutes.tsx`, `src/hooks/useCodexDraftFlow.ts`, `src/components/codex/create/*` (tipo/modelo, identidade, categorias, imagens provisórias C05, vínculos, revisão, prévia de troca de modelo, retorno ao primeiro inválido e descarte confirmado) e `src/components/codex/CodexDraftResumeBanner.tsx`. Criação rápida contextual (`CodexPanelQuickCreate.tsx`) preservada intacta.
- **Dossiê sempre em leitura (`read-first`) e C02:** `useCodexDossier.ts` abre sempre em leitura (`editingFields = false`), `Escape` em camadas, `SheetHeaderActions.tsx` expõe uma única entrada `"Editar ficha"` (oculta em Códice arquivado; `"Editar identidade"` apenas na edição), `SheetFields.tsx` recolhe categorias vazias na leitura, `StructureToolbar.tsx` mantém `"Opções da ficha"` / `"Salvar como modelo"` acessível após salvar e oculto em arquivado, `CategoryTabs.tsx` / `SortableCategoryTab.tsx` (sortable direto no `<button role="tab">` preservando `aria-required-children`) e `CategoryFieldList.tsx` / `SortableFieldItem.tsx` habilitam C02. `SheetLocalDrawer.tsx` propaga `data-gallery-mode`.
- **Correções críticas encontradas na verificação:**
  1. `src/hooks/drag/useSortableListDnd.ts`, `CategoryTabs.tsx` e `CategoryFieldList.tsx`: memorizado `keyed` e protegido `setIds` com `arraysEqual`, eliminando loop de re-renderização que congelava transições concorrentes do React Router 8 (`<Link>` atualizava `window.location.href` sem comitar a rota após `/codex/new` → `/codex/sheet`).
  2. `src/hooks/useCodexHub.ts`: restringido `lastCatalogKindRef` a `pathname === "/codex"` para impedir que `/codex/new?kind=...` poluísse `"Voltar ao Códice"`.
  3. `src/tests/e2e/codexSheetFactory.ts`: criada fábrica reutilizável (`createCompleteSheet`, `fillRequiredDraftFields`, `enterSheetEditMode`) para Fases 15–21; `enterSheetEditMode` agora aguarda URL e botão antes de clicar. `src/tests/e2e/codexMock.ts` atualizado com os 5 comandos C04.

## Verificações realmente executadas

- **Nativo (`python3 scripts/ai_checks.py verify --scope native`):** **exit 0** — `cargo fmt --check`, `cargo check --locked` (**0 warnings**), `cargo test --locked --lib` **104 passed, 0 failed, 4 ignored** (executado antes dos ajustes finais exclusivamente de frontend/E2E).
- **Frontend (`python3 scripts/ai_checks.py verify --scope frontend`):** **exit 0** — `npx tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **38/38 arquivos · 156/156 testes**, `npm run check:ui` (todos os `.tsx <= 70` linhas), `vite build` (**733 ms**), `webdriver.test.mjs` **4/4**.
- **Playwright (Chromium + Firefox, prévia estática `http://127.0.0.1:32571`, encerrada ao final):**
  - Matriz Fase 14 (`sheetLifecycle`, `codexSheet`, `codexStructure`, `codexDossierLayout`, `codexCatalog`, `panelWorkspaces`, `worldHub`, `codexTimelineLayout`, `editorCodexReturn`, `bookWorkspace`, `codex`, `codex13c`, `codex13c23`): **230/230 aprovados** (exit 0, incluindo baselines visuais e auditorias axe WCAG 2.1 AA).
  - `phase10Journeys`: **8/10 aprovados** (J2–J5 verdes em Chromium e Firefox, incluindo J3 de aparições/rascunhos independentes/galeria/modelo; J1 falha pré-existente do PR #143 no CTA de `/home`: `"Criar primeiro capítulo"` vs `"Retomar meu livro"`).
- **Auditoria visual Impeccable (`docs/testes/fase-14-fichas/`, gitignored):** inspecionadas 16 capturas originais (`/codex/new` e `/codex/sheet` claro/escuro em `800×600` e `1440×900`) e re-inspecionadas 6 capturas pós-ajuste (`sheet-read-*`, `sheet-archived-*`, `sheet-edit-*`). Hierarquia editorial limpa, cápsula de aba ajustada, zero ação de edição em arquivado, sem duplicação de `"Concluir edição"` e barra `"Dados da ficha"` com `"Opções da ficha"` preservando `"Salvar como modelo"` na leitura.
- **Pendências / limitações honestas:** homologação nativa desktop Tauri (WebView2 Windows / WebKitGTK Linux) permanece pendente; `phases34Worldbuilding.spec.ts` (teste legado de Quick Peek) não foi alterado; no card vazio de `Galeria` na lateral direita, o botão e o link `"Adicionar"` aparecem juntos (tratado pela Fase 15).
- **Próxima ação:** passar para **Fase 15 · Galeria** (`docs/ux/ciclo-2/15-galeria.md`). Nenhum commit, push ou PR foi executado.

---

# Ciclo de UX 2 · Fase 19.1 · Ativos compartilhados (C05)

**31/12/2026 · Antigravity · Branch `feature/ux-19-assets` sobre `develop` (`77a5fc6`, após merge da PR #154 / Fases 13C.2–13C.3).** Ficha: `docs/ux/ciclo-2/19-capas.md` · Contratos: `docs/ux/ciclo-2/contratos.md`.

## Inventário, compatibilidade e backup (C05)

- **Inventário reaproveitado:** pipeline local `image_assets` + `codex_entity_images` + `.mbwbackup` (`image = 0.25.10` já travado no `Cargo.lock`, zero novas dependências).
- **Esquema e compatibilidade (`src-tauri/migrations/20261231010000_shared_assets_c05.sql`):** migração aditiva preservando IDs, FKs e colunas legadas (`book_id`, `codex_entity_id`), adicionando `profile_id`, `asset_kind`, `owner_kind`, `owner_id`, `status` (`staging` | `active`), `orientation` (`1..=8`), `updated_at` e a tabela `asset_references` (com backfill automático de capas e galeria e checagem de integridade FK).
- **Pipeline compartilhado:** `src-tauri/src/services/asset_media.rs` valida limite de Base64 antes de alocar, magic bytes (PNG/JPEG/WebP; GIF opcional apenas no fluxo legado), dimensões (`<= 8192 px`) e memória (`<= 128 MB`) antes de decodificar, lê orientação EXIF (`1..=8`) preservando os bytes originais intactos e gera miniatura PNG descartável (`<= 480 px`) em `cache/thumbnails/<profile_id>/<asset_id>.png`.
- **Ciclo de vida e isolamento:** `staging/assets/<profile_id>/<owner_kind>/<owner_id>/` para temporários, promoção atômica para `images/shared/<profile_id>/`, limpeza de órfãos no startup (`> 24 h`, não-bloqueante), autorização por `profile_id` e contagem de referências (`asset_references`, `books.card_image_asset_id`, `codex_entity_images`) impedindo remoção de original compartilhado.
- **Backup `.mbwbackup`:** `BackupRepository::list_assets()` exporta apenas `status = 'active'` (excluindo `staging`); originais ativos são conferidos por SHA-256 e restaurados; miniaturas descartáveis são regeneradas sob demanda por `read_asset_media("thumbnail")`.
- **Comandos Tauri (11 novos, registrados em `src-tauri/src/lib.rs`) e cliente tipado (`src/lib/api/assets.ts` + `src/types/asset.ts`):** `stage_shared_asset`, `commit_staged_asset`, `cancel_staged_asset`, `import_shared_asset`, `get_shared_asset`, `list_owner_assets`, `attach_asset_reference`, `detach_asset_reference`, `list_asset_references`, `read_asset_media`, `cleanup_orphaned_staging_assets`, com prévia de navegador fiel e publicação de `"assets"` em `DataChange`.
- **Execução — CONCLUÍDA (nativo / frontend / governança):**
  - `python3 scripts/ai_checks.py verify --scope all` validou governança (**26/26**, `0.2.0-beta.1`) e frontend (**exit 0** — `tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **36/36 arquivos · 152/152 testes** incluindo `src/lib/api/assets.test.ts`, `check:ui`, `vite build`, `webdriver.test.mjs` **4/4**). Após corrigir `'profile'` em `asset_references`, `ON CONFLICT ... DO NOTHING`, `display_name` no teste e o import `self` não usado:
    - Nativo (`python3 scripts/ai_checks.py verify --scope native`): **exit 0** (`cargo fmt --check`, `cargo check --locked` com **0 warnings**, `cargo test --locked --lib` **102 passed, 0 failed, 4 ignored**, incluindo todos os 5 testes novos em `src-tauri/src/services/asset_tests.rs`: upgrade legado + backfill, magic bytes + EXIF Orientation 6, isolamento/cancelamento/recuperação de staging, preservação de original compartilhado no detach e round-trip `.mbwbackup` com exclusão de staging e regeneração de miniatura).
  - Playwright (Chromium + Firefox, prévia estática `http://127.0.0.1:32571`, encerrada ao final): `bookSettings`, `preparationForms`, `codex13c23` e demais cenários **52/58** verdes; as **6** falhas restantes (3 testes × 2 motores: `libraryCreationPanel.spec.ts:4`, `uiBookNavigation.spec.ts:8` e `uiBookNavigation.spec.ts:80`) são as pré-existentes de `develop` causadas por `LibraryResumeStrip` / `Continuar escrevendo` (PR #143), sem regressão introduzida por 19.1.
- **Pendências / limitações:** a interface visual de edição de capas (19.2–19.6) fica para o retorno após 18; homologação nativa desktop Tauri (WebView2 Windows / WebKitGTK Linux) permanece pendente.
- **Próxima ação:** passar para **14 · Fichas** (`docs/ux/ciclo-2/14-fichas.md`). Nenhum commit, push ou PR foi executado.

---

# Ciclo de UX 2 · Fases 13C.2 e 13C.3 · Entrada à esquerda e refinamento da consulta

**29/12/2026 · Antigravity · Branch `feature/ux-13c-codex-panel` sobre `develop` (`c43b81f`, após PR #150 / 13C.1, PR #151 / 11B e PR #152 / 20.1–20.3).** Ficha: `docs/ux/ciclo-2/13c-experiencia-codice.md` · Contratos: `docs/ux/ciclo-2/contratos.md`.

## Objetivo e plano Impeccable (`shape`, `clarify`, `adapt`, `harden`)

1. **13C.2 · Entrada à esquerda:** mover o `ContextualCodexPanel` no `AppShell` para a **esquerda** (`side="left"`, alinhando C10 com o editor), habilitar o botão **Códice** abaixo de Biblioteca no `/home` e na raiz de `/library` com seletor transitório de projetos do perfil (`CodexPanelProjectPicker`) sem navegar nem alterar `book_writing_resume`, preservando motivo acessível (`aria-disabled="true"`) em `/settings` e `/books/new`.
2. **13C.3 · Refinamento da consulta:** exibir `"Consultando"` / `"Trocar projeto"` no seletor, `"Salvar em"` + tipos personalizados + modelos compatíveis na criação rápida, tipo/procedência/status no detalhe da ficha, pendências verificáveis na Visão geral, indicador `Homônimo` e preservação de foco/seleção na Enciclopédia, contador e `"Limpar filtros"` na Linha do tempo, e nota de impacto na Personalização.
- **Execução — CONCLUÍDA (navegador / Vitest / governança):**
  - **13C.2 · Entrada à esquerda e seletor transitório:** `src/utils/activeProject.ts` + `activeProject.test.ts` (`isCodexProjectPickerRoute`), `src/hooks/useCodexBackTarget.ts` (`"Voltar ao Início"` para `/home`, `"Voltar à Biblioteca"` apenas na raiz de `/library` sem escopo, mantendo `"Voltar ao projeto"` para `/library?universeId|seriesId|bookId=...`), `src/hooks/useCodexProjectPickerData.ts`, `src/components/codex/panel/CodexProjectIcon.tsx`, `src/components/codex/panel/CodexPanelProjectPicker.tsx`, `src/hooks/useCodexPanelStore.ts` (estado transitório separado da rota, sem alterar URL ou `book_writing_resume`), `src/components/shared/AppShell.tsx` (painel à esquerda de `<main>`), `src/components/shared/SidebarCodexButton.tsx`, `src/hooks/useContextualCodexPanelMotion.ts` e `src/components/codex/panel/ContextualCodexPanel.tsx`.
  - **13C.3 · Consulta, criação rápida, detalhe e 4 seções:** `src/utils/codexScopeTree.ts` (`findCodexScopeName`), `src/components/codex/panel/CodexScopePicker.tsx` (`"Consultando"` / `"Trocar projeto"`), `src/components/codex/panel/CodexPanelDetail.tsx` (tipo personalizado, badge de arquivado e linha `Fonte:`), `src/hooks/useQuickCreateCodex.ts` + `src/components/codex/panel/CodexPanelQuickCreate.tsx` (`"Salvar em:"`, tipo personalizado e modelo compatível preservando guarda de descarte 13C.1D), `src/components/codex/CodexOverviewPending.tsx` + `CodexOverviewLists.tsx` + `CodexOverview.tsx`, `src/components/codex/CodexCatalog.tsx` + `CodexCatalogCard.tsx` (badge `Homônimo` e foco/seleção preservados na troca `Grade ↔ Lista`), `src/components/codex/timeline/TimelineList.tsx` (`"Limpar filtros"`, contador e espaçamento `flex flex-col gap-4`) e `src/components/codex/ModelPreview.tsx` (contagem e nota de impacto).
  - **Testes:** `src/tests/e2e/contextualCodex.spec.ts` (atualizado para `/home` e raiz de `/library` abrindo seletor à esquerda) e `src/tests/e2e/codex13c23.spec.ts` (novo: seletor transitório sem alterar `writingResumes`, tipo personalizado + modelo compatível + `"Salvar em"`, 4 seções e axe WCAG 2.1 AA em claro/escuro nas larguras `800×600`, `1440×900`, `1920×1080`).
  - **Verificações realmente executadas:**
    - `python3 scripts/ai_checks.py verify --scope frontend`: **exit 0** — `tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **35/35 arquivos · 150/150 testes**, `check:ui` (todos os `.tsx <= 70` linhas), `vite build` (**681 ms**), `webdriver.test.mjs` **4/4**.
    - `python3 scripts/ai_checks.py verify --scope governance && git diff --check`: **exit 0** — **26/26** testes (`0.2.0-beta.1`).
    - Playwright (Chromium + Firefox, prévia estática isolada `http://127.0.0.1:32571`, encerrada ao final, zero baselines alterados): `codex13c23` **18/18**, `worldHub` **16/16**, revalidação pós-ajuste de espaçamento em `TimelineList.tsx` (`codex13c23` + `worldHub` **34/34**), e regressões `codex13c`, `contextualCodex`, `editorCodexReturn`, `editorPanels`, `uiSidebar`, `codex`, `libraryRecentBooks`, `panelWorkspaces` e `sidePanelMotion` verdes nos dois motores (total de **264/264** cenários verificados).
  - **Auditoria visual Impeccable (`shape`, `clarify`, `adapt`, `harden`, `critique`, `audit`, `polish`):** inspecionadas 20 capturas em `docs/testes/fase-13c-2-3/` (gitignored) — claro e escuro em `800×600`, `1440×900` e `1920×1080` (`/home`, `/library` transitório/criação rápida/detalhe e 4 seções de `/codex`). Corrigida a sobreposição do contador `"1 acontecimento"` abaixo da busca em `TimelineList.tsx` (`flex flex-col gap-4`) com re-captura validada nos dois temas.
  - **Pendências / limitações:** homologação nativa desktop Tauri (WebView2 Windows / WebKitGTK Linux) permanece pendente; `phases34Worldbuilding.spec.ts` (teste legado de Quick Peek) não foi alterado; zero alterações em `src-tauri/` ou migrações. Nota de CI: links locais em blocos antigos de `TASK.md` apontando para os 3 docs locais não commitados do Codex podem falhar no job remoto `Governance` até que a branch documental seja integrada em `develop`.
  - **Próxima ação:** passar para **19.1** (`docs/ux/ciclo-2/19-capas.md`). Nenhum commit, push ou PR foi executado.

---

# Ciclo de UX 2 · Fase 20.1–20.3 · Laterais independentes no editor (C10)

**28/12/2026 · Antigravity · Branch `feature/editor-20-panels` sobre `develop` (`e795772`, após PR #150 / 13C.1 e PR #151 / 11B).** Ficha: `docs/ux/ciclo-2/20-paineis.md` · Contratos: `docs/ux/ciclo-2/contratos.md`.

## Objetivo e plano Impeccable (`shape` → `extract`, `layout`, `adapt`, `harden`)

Reposicionar o Códice contextual à **esquerda** no editor e unificar **Capítulos, Revisão e Histórico** em uma única lateral direita com abas (`tablist`/`tab`/`tabpanel`) e fallback de seletor compacto quando a largura do cabeçalho não comportar os três nomes. Ambos os lados são independentes (sem exclusão mútua), respeitam C01 v1.2, C02 (`@dnd-kit`), a regra exata de `560 px` úteis no editor e no máximo **1** sobreposição ativa por vez.

- **Modo:** `Operate` (navegação, revisão, versões e consulta); `Read` no detalhe da ficha.
- **Composição aprovada (20.1):** `[Menu principal] → [Códice (esquerda, 320–384 px)] → [Manuscrito] → [Capítulos | Revisão | Histórico (direita, 360 px / trilho 48 px)]`. O Códice global no `AppShell` permanece como está até `13C.2`.
- **Critérios de aceite:** largura estável sem saltos ao alternar abas, teclado `ArrowLeft`/`ArrowRight`/`Home`/`End` + `Enter`/`Space` + `Tab`, preservação de rascunhos de comentário e rótulo de snapshot por capítulo, seleção reversa em parágrafo 43 acentuado repetido (contínuo e paginado), modo foco preservando arranjo anterior, divisória esquerda ampliando para a direita com cancelamento por `Escape`, e `C02` intacto à direita.
- **Execução — CONCLUÍDA (navegador / Vitest / governança):**
  - **Modelo C10 puro:** `src/utils/editorPanelsLayout.ts` + `editorPanelsLayout.test.ts` (fronteira exata `559 / 560 / 561 px`, ambos acoplados a `1440 px`, precedência por `lastOpenedSide`, no máximo 1 overlay ativo, modo foco ocultando lateral direita).
  - **Códice contextual à esquerda:** `codexPanel.module.css`, `CodexPanelResizeHandle.tsx` (`side="left"`: arrastar/seta direita amplia, `Escape` cancela), `useContextualCodexPanelMotion.ts`, `ContextualCodexPanel.tsx`.
  - **Lateral direita unificada (`Capítulos | Revisão | Histórico`, todos `.tsx <= 70` linhas):** `useEditorRightPanelState.ts`, `useEditorPanelsLayout.ts`, `useMainEditorState.ts` (removida exclusão mútua entre esquerda e direita), `useCodexSelection.ts` (invalida por revisão e retorna `boolean`), `useSnapshotForm.ts` + `NewSnapshotForm.tsx` + `VersionDrawerBody.tsx` (rascunho do rótulo preservado por capítulo), `src/components/books/editor/rightPanel/*` (`EditorRightPanel`, `EditorRightPanelHeader` com `tablist` + fallback `<select>`, `EditorRightPanelCollapsed`, `EditorRightPanelBody`, `ChaptersTabPanel` com C02 `@dnd-kit`, `ReviewTabPanel`, `VersionsTabPanel`, `useRightPanelHeader`, `useRightPanelCollapseFocus`, `editorRightPanel.module.css`) e `EditorWorkspace.tsx`.
  - **Verificações realmente executadas:**
    - `python3 scripts/ai_checks.py verify --scope frontend && python3 scripts/ai_checks.py verify --scope governance && git diff --check`: **exit 0** — `tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **34/34 arquivos · 148/148 testes**, `check:ui` (todos os `.tsx <= 70` linhas), `vite build` (**791 ms**), `webdriver.test.mjs` **4/4**, governança **26/26** (`0.2.0-beta.1`).
    - Playwright (Chromium + Firefox, prévia estática isolada `http://127.0.0.1:32571`, encerrada ao final, zero baselines alterados):
      - Matriz completa (`editorPanels`, `editorChrome`, `editorCodexReturn`, `review`, `reviewConcurrency`, `versionHistory`, `sidePanelMotion`, `liveReorder`, `contextualCodex`, `uiMotion`): **158/164** na primeira passada (100% de `editorChrome`, `editorCodexReturn`, `contextualCodex`, `review`, `reviewConcurrency`, `versionHistory`, `liveReorder` e `uiMotion` verdes).
      - Revalidação pós-correção (`useRightPanelCollapseFocus.ts` + escopo de botão no trilho em `editorPanels.spec.ts`): `sidePanelMotion` **22/22** e `editorPanels` **10/10** verdes nos dois motores.
  - **Auditoria visual Impeccable (`shape`, `extract`, `layout`, `adapt`, `harden`, `critique`, `audit`, `polish`):** inspecionadas 10 capturas em `docs/testes/fase-20-1-3/` (gitignored) — claro e escuro em `1440×900` (ambos lados acoplados, troca estável de abas sem salto, trilho direito recolhido simétrico de `48 px`) e `800×600` (overlay único à esquerda). Sem defeitos visuais remanescentes.
  - **Pendências / limitações:** `phases34Worldbuilding.spec.ts` (teste legado de Quick Peek) não foi alterado nem incluído nesta bateria; homologação desktop Tauri (WebView2 Windows / WebKitGTK Linux) permanece pendente.
  - **Próxima ação:** passar para **13C.2** (`feature/ux-13c-codex-panel` — entrada global do Códice à esquerda no `AppShell` e escolha de projeto sem sair de Início/raiz da Biblioteca). Nenhum commit, push ou PR foi executado.

---

# Ciclo de UX 2 · Fase 11B · Movimento de todos os menus laterais

**28/12/2026 · Antigravity · Branch `feature/ux-11b-side-panels` sobre `develop` (`50f24b5`, merge da PR #150 / Fase 13C.1).** [Ficha 11B](docs/ux/ciclo-2/11b-paineis-movimento.md) · [Contratos C01/C10](docs/ux/ciclo-2/contratos.md) · [Coordenação](docs/ux/ciclo-2/coordenacao.md)

## Objetivo e plano Impeccable (`shape` + `animate`)

Unificar a entrada e saída deslizante reversível e interruptível em todas as superfícies laterais que abrem/fecham no aplicativo, preservando integralmente o nó editável do editor, a seleção orientada, o arraste C02 (`@dnd-kit`), o foco acessível e o modo `prefers-reduced-motion: reduce`. Mantém as posições atuais (Capítulos à esquerda; Códice, Revisão e Histórico à direita) — a transferência de lados acontece em 20.1–20.3 e 13C.2.

- **Modo:** `Operate` (transições rápidas e contidas de continuidade espacial: `--motion-enter` `200 ms` com `--motion-ease-out` na entrada; `--motion-normal` `180 ms` com `--motion-ease` na saída).
- **Momento focal:** o painel nasce na borda de origem, retorna pelo mesmo lado e inverte suavemente a partir da posição atual quando interrompido, sem animar o manuscrito nem criar *containing block* sobre `DragOverlay` em repouso (`transform: none` quando `data-panel-settled="true"`).
- **Lote 11B.1 · Inventário completo de superfícies laterais:**
  1. `AppSidebar` / `.workspace-navigation` (global, esquerda): desktop fixo `48 ↔ 216 px`; mobile `< 700 px` sobreposto `216 px` + scrim. Disparadores: `Expandir menu`/`Recolher menu` e `Abrir menu`/`Fechar menu`.
  2. `ContextualCodexPanel` (global + `/books/editor`, direita): fixo/sobreposto pela regra exata de `560 px` úteis (descontando reserva esquerda); redimensionável `320–384 px` sem transição nem IPC por pixel (`Escape` cancela arraste).
  3. `EditorSidebar` (`/books/editor`, esquerda): recolhido `48 px` ↔ aberto `244 px` com C02 `@dnd-kit` protegido (`transform: none` em repouso).
  4. `EditorReviewPanel` / `ReviewDrawer` (`/books/editor`, direita): fixo/sobreposto pela mesma regra de `560 px` úteis + scrim + trap de foco.
  5. `EditorVersionPanel` / `VersionDrawer` (`/books/editor`, direita): fixo/sobreposto pela mesma regra de `560 px` úteis + scrim + trap de foco.
  6. `CodexDocVersionPanel` (`/codex/editor`, direita): fixo/sobreposto pela mesma regra de `560 px` úteis + scrim + trap de foco.
  7. `CodexNavigation` (`/codex/sheet`, esquerda): alternado por `Ver fichas`/`Ocultar lista` sem desmontar o detalhe nem perder rascunho.
  8. `LibraryCollections` (`/library`, esquerda desktop / gaveta superior estreita `<= 952 px` grade ou `<= 740 px` lista): coluna estática no desktop (preserva C02); gaveta animada em contêiner estreito.
  9. `SheetLocalDrawer` (`/codex/sheet`, gaveta local): anima abertura/fechamento em `none ↔ ativo`, mantendo o contêiner estável sem re-animar na troca entre `identity`/`gallery`/`appearances`/`relations`.
- **Colunas estáticas e controles flutuantes (excluídos do slide lateral):** `CodexSectionNav`, `PreviewToc`, `VersionsSidebar`, `EditorFloatingToolbar`, `ActionPopover`, `CodexContextPopover`, `TitleBarCrumbOverflow`, `SidebarTooltip`, `Modal`.
- **Nota sobre CI da PR #150:** merge concluído em `50f24b5` com 4/5 checks verdes (`Detect affected scopes`, `Governance`, `Frontend`, `Native Rust`). `Browser static export` atingiu timeout por 24 falhas pré-existentes já presentes em `develop` (desde a PR #143 / `LibraryResumeStrip`, run `52209666219`). A única regressão introduzida pela PR #150 (`src/hooks/useCompactCrumbs.ts` compactando caminhos de 3 níveis em `uiBookNavigation.spec.ts:51`) foi corrigida e validada em Chromium e Firefox.
- **Execução — CONCLUÍDA (navegador / Vitest / governança):**
  - **Núcleo C01 v1.2:** `src/utils/sidePanelMotion.ts`, `src/utils/sidePanelMotion.test.ts`, `src/hooks/useSidePanelMotion.ts`, `src/hooks/useOverlayFocusTrap.ts`, `src/hooks/useCodexOverlayMode.ts` (com `reservedWidth` para fronteira exata `559 / 560 / 561 px`), `src/components/shared/interactions.css` (`--motion-enter` `200 ms`, `--motion-normal` `180 ms`, `transform: none` quando `data-panel-settled="true"` para C02 `@dnd-kit`, `data-resizing="true"` sem transição, scrim coordenado e `prefers-reduced-motion: reduce`).
  - **9 superfícies integradas (todos os `.tsx <= 70` linhas):** `AppSidebar`/`.workspace-navigation` (`useMobileViewport.ts`, `AppShell.tsx`, `sidebar.css`, `workspace.css`), `ContextualCodexPanel` + `CodexPanelResizeHandle` (`useContextualCodexPanelMotion.ts`, sem IPC por pixel, `Escape` cancela arraste), `EditorSidebar` (`useEditorSidebarMotion.ts`, `EditorSidebarCollapsed.tsx`), `EditorReviewPanel`/`ReviewDrawer`/`review.module.css`, `EditorVersionPanel`/`VersionDrawer`/`versions/types.ts` (`useEditorPanelsLayout.ts`), `CodexDocVersionPanel` + `CodexDocVersionControls.tsx` + `codex/editor/Main.tsx`, `CodexNavigation` + `CodexWorkspace.tsx` (`routeKey` inclui `selectedId`) + `codexStudio.module.css`, `LibraryCollections` + `panelWorkspace.module.css`, `SheetLocalDrawer.tsx` (contêiner estável na troca de abas).
  - **Verificações realmente executadas:**
    - `python3 scripts/ai_checks.py verify --scope frontend && python3 scripts/ai_checks.py verify --scope governance && git diff --check`: **exit 0** — `tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **33/33 arquivos · 142/142 testes**, `check:ui` (todos os `.tsx <= 70` linhas), `vite build`, `webdriver.test.mjs` **4/4**, governança **26/26** (`0.2.0-beta.1`).
    - Playwright (Chromium + Firefox, prévia estática isolada `http://127.0.0.1:32571`, zero baselines alterados):
      - Matriz completa (`uiMotion`, `uiHover`, `uiSidebar`, `liveReorder`, `contextualCodex`, `editorCodexReturn`, `panelWorkspaces`, `review`, `versionHistory`, `sidePanelMotion`, `codex13c`): **178/192** na primeira passada (100% das suítes pré-existentes verdes, exceto `panelWorkspaces.spec.ts:27` por `scrollTop` durante entrada da lista).
      - Revalidação pós-ajuste (`panelWorkspaces -g "codex keeps its list"`, `sidePanelMotion`, `uiBookNavigation -g "titlebar keeps the only book path"`): **100% verde nos dois motores** (incluindo `559/560/561 px` com menu compacto e expandido, `data-panel-settled`, inversão na reabertura, movimento reduzido, preservação de seleção/digitação/`Ctrl+Z` em contínuo e paginado, C02 `@dnd-kit`, `Escape` em redimensionamento e criação rápida protegida 13C.1D).
  - **Auditoria visual Impeccable (`shape`, `animate`, `adapt`, `harden`, `critique`, `audit`, `polish`):** inspecionadas 8 capturas em `docs/testes/fase-11b/` (gitignored) — sequência de abertura/fechamento esquerdo e direito, comparação com movimento reduzido e fronteira `559 px` (overlay com scrim) vs `560 px` (fixo) em claro e escuro. Sem defeitos visuais remanescentes.
  - **Pendências / limitações:** homologação nativa desktop Tauri (WebView2 Windows / WebKitGTK Linux) e correção das 24 falhas pré-existentes de `develop` (PR #143) permanecem pendentes em entregas próprias.
  - **Próxima ação:** passar para a fase **20.1–20.3** (reposicionamento independente das laterais no editor, conforme C10). Nenhum commit, push ou PR da Fase 11B foi executado.

---

# Ciclo de UX 2 · Revisão do manual e passagem para 13C.1

**28/12/2026 · Codex · Planejamento em `develop` sobre `3cdd643`.** [Manual oficial](docs/ux/ciclo-2/README.md) · [Instrução para Antigravity](docs/ux/ciclo-2/prompt-antigravity.md) · [Aceite A–E](docs/ux/ciclo-2/13c-experiencia-codice.md)

- **Objetivo.** Recuperar o planejamento das fases 11–22 em Markdown versionável e preparar a implementação pelo Antigravity. Preservar R01–R10, C01–C11 e as quinze jornadas anteriores. Ampliar para J20.
- **Escopo.** Índice, pesquisa, coordenação, contratos, prompts, novas fichas 11B e 13C, dependências das fichas existentes e referências no mapa e no registro visual. Sem mudança de aplicativo, dados ou migração.
- **Decisões.** As fases 11, 12 e 13, incluindo 13B, são a base concluída. A configuração à direita descrita no histórico abaixo registra o aplicativo recuperado. O novo destino aprovado é Códice independente à esquerda, Capítulos, Revisão e Histórico em abas à direita, slide em todos os menus laterais e escolha de projeto no painel pelo Início e pela raiz da Biblioteca. Durante a escrita, mostrar menções locais e o estado do capítulo. Destaque opcional e ficha completa sob demanda.
- **Aceite documental.** Uma sequência, instrução independente da conversa, links locais válidos e nenhum arquivo do manual ignorado. A [pesquisa](docs/ux/ciclo-2/pesquisa-codice.md) separa evidência de partida e testes a executar.
- **Verificação desta revisão.** `python3 scripts/ai_checks.py verify --scope governance` aprovado (26/26), `git diff --check` sem erros. Inspeção local dos 22 arquivos do manual com 149 links internos válidos, sequências R01–R10, C01–C11 e J1–J20 completas e nenhum arquivo ignorado segundo `git check-ignore --no-index`. Sem execução de testes do aplicativo nesta alteração documental.
- **Próxima ação.** Antigravity implementa 13C.1 A–E em `feature/ux-13c-codex-experience`. A próxima passagem é 11B. Codex revisa os resultados. A homologação desktop de 13B continua pendente. Os resultados abaixo pertencem a entregas anteriores.

<details>
<summary>Comandos propostos para publicar somente o planejamento, após autorização</summary>

Executar na raiz com as mudanças documentais sobre a base conferida. Revisar o conteúdo preparado antes do commit. A branch de documentação é independente da branch de implementação.

```bash
git status --short --branch
git switch -c feature/ux-ciclo-2-plano-13c
git add -- TASK.md docs/README.md docs/frontend-design.md
git add -- docs/ux/ciclo-2/{README,contratos,coordenacao,pesquisa-codice,prompt-antigravity,prompt-codex}.md
git add -- docs/ux/ciclo-2/{11b-paineis-movimento,13b-codice-contextual,13c-experiencia-codice,14-fichas,15-galeria,16-relacoes,17-atlas,18-tramas,19-capas,20-paineis,21-escrita,22-validacao}.md
git diff --cached --check
git diff --cached --stat
git commit -m "docs(ux): atualizar o ciclo 2 e preparar a fase 13C do Códice"
git push -u origin feature/ux-ciclo-2-plano-13c
gh pr create --base develop --head feature/ux-ciclo-2-plano-13c --title "docs(ux): atualizar o ciclo 2 e preparar a fase 13C do Códice" --body "Consolida o manual versionável, a pesquisa, as decisões das laterais e as jornadas J1–J20. Define a execução do lote 13C.1 pelo Antigravity. Mudança exclusivamente documental."
```

</details>

---

# Ciclo de UX 2 · Fase 13C.1 · Correções funcionais do Códice (Lotes A–E)

Data: 28/12/2026. Branch `feature/ux-13c-codex-experience` no worktree `/home/rafael/dev/projetos/pessoais/my-book-writer-ux-13c`, base `develop` (`3cdd6435638a6a985153b7f444d41133b1fee40f`). Manual de referência consultado na raiz principal (`/home/rafael/dev/projetos/pessoais/my-book-writer/docs/ux/ciclo-2/`).

## Objetivo e plano Impeccable (`shape`)

Corrigir as cinco fragilidades críticas de consulta, navegação, criação e estados do Códice mantendo a disposição atual das laterais (Capítulos à esquerda, Códice/Revisão/Histórico à direita), sem migrações SQLite nem mudanças de direção visual.

- **Modo:** `Operate` para busca, filtros, paginação, criação rápida e breadcrumbs; `Read` para detalhe da ficha e Visão geral.
- **Identidade preservada:** `PRODUCT.md`, `DESIGN.md`, `EB Garamond` / `Inter`, tokens semânticos, barra superior `48 px` e menu lateral `48/216 px`.
- **Critérios de aceite (A–E):**
  - **A · Breadcrumbs:** derivação única da seção (`Visão geral`, `Enciclopédia`, `Linha do tempo`, `Personalização`, ficha e documento) mantendo o projeto solicitado, link `Códice` para Visão geral do projeto, `aria-current="page"` e compactação acessível `…` em `800×600`.
  - **B · Busca completa antes da paginação:** `query`, filtros, abrangência, `entity_ids`, `offset` e `limit` no serviço nativo e na prévia web; `total_count`; ordem estável; deduplicação por ID; descarte de respostas antigas; Zuleica encontrada além das primeiras 500 de 512 fichas; homônimos e referências resolvidos no acervo inteiro; isolamento por perfil.
  - **C · Expandir e voltar:** preservar consulta, filtros (com e sem texto), abrangência, ficha, rolagem e seleção orientada do editor (incluindo parágrafos repetidos), sem prosa na URL, descartando âncoras inválidas em capítulo removido/alterado.
  - **D · Criação rápida protegida:** confirmação explícita ao sair com rascunho (Escape, Cancelar, fechar, expandir, trocar projeto, links e histórico), Escape fecha direto se vazio, bloqueio de envio duplo, `client_request_id` idempotente contra gravação incerta, limpeza na troca de perfil e preservação de valores em erro.
  - **E · Estados vazios e recentes:** distinguir carregamento, vazio editável (ação única de criação), busca/filtros sem resultado (exibindo termo/recorte e limpar), favoritos vazios, erro recuperável e arquivado somente leitura; separar “Consultadas recentemente” de “Editadas recentemente”.

## Estado da execução — CONCLUÍDA (navegador / Vitest / Rust-SQLite)

- **Lote A · Breadcrumbs unificados:** concluído (`CODEX_SECTION_LABELS`, `resolveCodexRouteSection`, `codexProjectFromParams`, `useTitleBarCrumbs`, `useCodexHub`, `CodexHeader`, `CodexSectionNav` com `aria-current="page"`, compactação acessível `…` via `useCompactCrumbs` + `TitleBarCrumbOverflow` sem oscilação de `ResizeObserver`).
- **Lote B · Busca em todo o acervo antes da paginação:** concluído (`entity_ids` em `ContextualCodexQueryInput` TS/Rust, dobramento de marcas combinantes Unicode em `normalize_search`, `useCodexPanelSearch` com `PAGE_SIZE = 50`, descarte de respostas antigas por sequência monotônica, `loadMore()`, favoritos e consultados recentemente independentes da página 1, resolução de referências por ID em `useCodexPanelSheet`, homônimos no acervo inteiro em `useQuickCreateCodex` e lookup por seleção em `useCodexPanelStore`).
- **Lote C · Expandir e voltar com contexto:** concluído (`editorSelectionAnchor.ts`, `handoff.ts` em `sessionStorage`, captura de âncora orientada em `useCodexSelection`, restauração validada por revisão/tamanho em `useChapterVisit`, prioridade do handoff sobre preferências em `useCodexHub`, restauração do painel ao retornar ao mesmo `projectKey` via `lastExpandedRef`, guarda de `originHref` no carregamento inicial `null -> profileId`, fallback de capítulo removido em `useCodexBackTarget` e `EditorNotFound`).
- **Lote D · Criação rápida protegida:** concluído (`client_request_id` idempotente em TS/Rust/browserContext com cache limitado a 512 entradas gravado após commit, guarda `DiscardChangesModal` em Escape/Voltar/Cancelar/Fechar/Scrim/Expandir/links/histórico/`beforeunload`, reset de `panelView` para `"list"` ao confirmar descarte, trava síncrona contra clique duplo e limpeza na troca de perfil).
- **Lote E · Estados vazios e recentes:** concluído (`CodexPanelState`, `CodexPanelFooter` com `hideCreate`, `CodexCatalogGuidance`, landmarks `aria-label` em `CodexOverviewEntityList`, separação entre “Consultadas recentemente” via `codex_entity_views` e “Editadas recentemente” via `updated_at`, gravação de visita movida para `codex/sheet/Main.tsx` para evitar escrita duplicada pelo breadcrumb).
- **Impeccable (`shape`, `craft-floor`, `clarify`, `harden`, `adapt`, `critique`, `audit`, `polish`):** inspecionadas 11 capturas em `docs/testes/fase-13c-1/` (gitignored) cobrindo claro e escuro em `800×600`, `1440×900` e `1920×1080`. Achado corrigido: `CodexPanelState` sem `flex-1` elevava o rodapé ao meio do painel; ajustado com `min-h-0 flex-1 justify-center overflow-y-auto` e revalidado visualmente em claro e escuro.
- **Verificações realmente executadas:**
  - `python3 scripts/ai_checks.py verify --scope all`: **exit 0** — governança **26/26** (`0.2.0-beta.1`), `npx tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **32/32 arquivos · 136/136 testes**, `npm run check:ui` (todos os `.tsx <= 70` linhas), `vite build` (**668 ms**, aviso de chunk > 500 kB mantido), `cargo fmt --check`, `cargo check --locked`, `cargo test --locked --lib` **97 aprovados, 0 falhas, 4 ignorados** (inclui `contextual_search_filters_512_entities_before_pagination_and_keeps_idempotency`).
  - `git diff --check`: **limpo (exit 0)**.
  - Playwright (Chromium + Firefox, prévia estática isolada `http://127.0.0.1:32571`, dados sintéticos):
    - Matriz completa (`contextualCodex`, `editorCodexReturn`, `uiSidebar`, `codex` incl. `codex13c`/`codexSheet`/`codexCatalog`/`codexDossierLayout`/`codexStructure`/`codexTimelineLayout`, `worldHub`, `libraryRecentBooks`, `panelWorkspaces`): **210/214** na passada completa (2 falhas idênticas nos dois motores: `codex.spec.ts:29` e `codexDossierLayout.spec.ts:94`), corrigidas em seguida.
    - Revalidação pós-correção (`codex.spec.ts`, `codexDossierLayout.spec.ts`, `codex13c.spec.ts`): **72/72 aprovados**.
    - Revalidação pós-polimento de `CodexPanelState.tsx` (`codex13c.spec.ts`, `contextualCodex.spec.ts`): **42/42 aprovados**.
    - **Zero baselines visuais alterados.**
- **Evidência desktop / pendências:** testes Rust/SQLite nativos reais executados via `cargo test --locked --lib` (97/97). Homologação de runtime desktop Tauri/WebView2 (Windows) e WebKitGTK (Linux) com banco sintético isolado e reinicialização permanece **pendente** — testes de navegador/mock não substituem prova de desktop.
- **Migrações:** zero alterações ou adições em `src-tauri/migrations/`.
- **Próxima ação:** passar para a fase **11B** (movimento lateral unificado), preservando o manual atualizado em `/home/rafael/dev/projetos/pessoais/my-book-writer/docs/ux/ciclo-2/`. Nenhum commit, push, PR ou merge foi executado.

---

# Fase 13.1 · Códice contextual e experiência de escrita (C03 v3 + coordenação C10)

Data: 27/12/2026. Branch `feature/worldbuilding-13-hub` (preservando todas as alterações locais não commitadas e as 14 migrações já aplicadas).

## Adendo de planejamento · 13B · 27/12/2026

A [fase 13B](docs/ux/ciclo-2/13b-codice-contextual.md) é a evolução chamada 13.1 neste registro. Preservar os artefatos anteriores. O botão abaixo de Biblioteca abre o Códice com deslizamento à esquerda. Capítulos passa à direita. Comparar abas de Capítulos, Revisão e Histórico no mesmo contêiner direito e seletor compacto conforme [C10](docs/ux/ciclo-2/contratos.md) e [fase 20](docs/ux/ciclo-2/20-paineis.md). Atualizar A e B antes da escolha visual. As capturas do Marco 1 não validam a nova posição.

Escopo deste adendo limitado à documentação. Sincronizados índice, coordenação, contratos, fichas 11–22 e manual local Markdown/HTML. Governança 26/26 e `git diff --check` aprovados. No manual HTML, Chromium e Firefox a 800 × 600 e 1440 × 900 confirmaram 18 seções, 15 jornadas, links internos válidos e ausência de transbordamento horizontal da página. Pendente implementar e verificar o aplicativo, incluindo retorno de seleção, comentários e rascunhos nas jornadas J9–J15.

## Objetivo e decisões aprovadas (implementação concluída em navegador/Vitest/Rust-SQLite)

Evoluir o Códice para uma ferramenta contextual permanente durante a organização, o planejamento e a escrita, mantendo a identidade visual editorial, o fluxo offline local-first e a compatibilidade com C03 v2.

- **Direção visual aprovada:** **Opção 3 — Híbrida Recomendada** (Composição A compacta para painel lateral de consulta/lista/busca/criação rápida e faixa de retomada na Biblioteca; Composição B editorial para detalhe da ficha no painel e ambiente expandido em `/codex`).
- **Adendo de implementação aprovado pelo usuário (precedência sobre a nota 13B acima):** o botão **Códice** (`BookMarked`) vive permanentemente na barra lateral principal (`Início` → `Biblioteca` → `Códice`, acima dos `Livros recentes` recolhíveis), com `aria-disabled="true"` e explicação acessível quando nenhum projeto está aberto, e estado ativo (`data-codex-active`) independente de `aria-current`. O painel abre **à direita**, coexistindo com **Capítulos à esquerda** (`[Menu principal] [Capítulos] [Editor] [Códice]`), compartilhando o lado direito em exclusão mútua com Revisão e Histórico (C10). Eliminados `<ProjectNav>` redundante e o botão duplicado de Códice na barra convencional expandida do editor. Preservados `CodexAction` no modo foco e no menu `Mais` em telas estreitas, atalho configurável `Mod+Shift+K`, ações de seleção (`EditorFloatingToolbar`), expansão para `/codex` e todas as rotas existentes.
- **Não antecipado:** `Relações` (Fase 16) e `Cronologia` (Fase 17) não aparecem antes da implementação funcional.
- **Escopo implementado:**
  - Lote 1 (C03 v3 + dados): migração aditiva `src-tauri/migrations/20261227010000_codex_context_and_resume.sql` (`codex_entity_work_links`, `codex_entity_views` separado de `updated_at`, `book_writing_resume`, `codex_panel_preferences`, triggers de isolamento e índices agrupados; 14 migrações anteriores intactas, checksum de `20261226020000` preservado), 12 comandos Tauri registrados em `src-tauri/src/lib.rs`, `src-tauri/src/{domain,repositories,services,commands}/codex/{context,resume}.rs`, `src/types/codexContext.ts`, `src/lib/api/codexContext.ts`, `src/lib/codex/{storage,browserContext}.ts`, `src/lib/data/codexResources.ts` e `src/utils/codexContextualSearch.ts`.
  - Etapas 1–4 (UI + Adendo): `src/utils/activeProject.ts`, `src/hooks/{useCodexPanel,useCodexPanelStore,useCodexPanelSheet,useQuickCreateCodex,useCodexOverlayMode,useChapterVisit,useWritingResume}.ts` (sem IPC duplicado em rotas expandidas `/codex/*`), `src/components/shared/{CodexPanelProvider,SidebarCodexButton,SidebarNav,AppShell}.tsx`, `src/components/codex/panel/*`, integração em `EditorWorkspace.tsx`, `EditorFloatingToolbar.tsx`, `useMainEditorState.ts` e `Main.tsx`, `src/components/library/{LibraryResumeStrip,LibraryCreateHeaderButton,libraryResume.module.css}`, `ContinueCard.tsx`, e ambiente expandido (`CodexExpandedTopBar`, `CodexSectionNav`, `CodexWorkspace`, `CodexHeader`, `CodexOverview`, `CodexOverviewLists`).
  - Correções finais de testes: `codexDossierLayout.spec.ts:100` (disparo da falha simulada somente após `Aparições no manuscrito` montar), `uiMock.ts` (comandos IPC da fase 13.1), `codex.spec.ts`, `codexSheet.spec.ts`, `worldHub.spec.ts`, `libraryRecentBooks.spec.ts` e 2 baselines de `panelWorkspaces.spec.ts` inspecionados visualmente antes da atualização (`library-catalog-light.png` e `library-catalog-dark.png`).
- **Verificações executadas:**
  - `python3 scripts/ai_checks.py verify --scope all && git diff --check`: **aprovado (exit 0)** — governança 26/26 (`0.2.0-beta.1`), `tsc --noEmit`, `eslint src --max-warnings=0`, Vitest **31/31 arquivos · 130/130 testes**, `check:ui` (`.tsx <= 70` linhas), `vite build` (**707 ms**, aviso de chunk > 500 kB mantido), `cargo fmt --check`, `cargo check --locked`, `cargo test --locked --lib` **96 aprovados, 0 falhas, 4 ignorados**.
  - Migrações: `git status --short src-tauri/migrations` confirmou **zero** alterações nas 14 migrações anteriores.
  - Playwright (Chromium + Firefox, dados sintéticos): **242/242 aprovados** nas 15 suítes verificadas (`contextualCodex`, `editorCodexReturn`, `uiSidebar`, `codex`, `codexSheet`, `codexDossierLayout`, `codexCatalog`, `codexTimelineLayout`, `worldHub`, `libraryRecentBooks`, `liveReorder`, `panelWorkspaces`, `review`, `versionHistory`, `editorChrome`). Primeira passada: 238/242; revalidação de `codexDossierLayout` e `libraryRecentBooks` após correção: **38/38**.
  - Evidências visuais (gitignored): `docs/testes/fase-13-1/galeria.html` (**72 capturas**, 0 erros) e `docs/testes/fase-13-1/aplicacao.html` (**40 capturas** pós-polimento de `LibraryResumeStrip` e `.avatarCompact`, 0 erros).
- **Estado / pendências:** homologação desktop nativa pendente (`npm run tauri dev` / WebKitGTK e Windows/WebView2 com banco sintético novo, migrado e reinicialização). `src/components/shared/ProjectNav.tsx` permanece untracked sem uso após remoção das abas redundantes. Nenhum commit, push ou PR executado.

---

# Ciclo de UX 2 · Fase 13 · Central de mundo e enciclopédia (C03)

Data: 26/12/2026. Branch `feature/worldbuilding-13-hub` criada na raiz principal
a partir de `develop` (`b58e0db306dec0de4a7b50ca115092e43d656c34`, após merge do
PR #142).

## Revisão atual · C03 v2 · 27/12/2026

Objetivo. Abrir o Códice do projeto a partir da Biblioteca, retomar o manuscrito no mesmo livro e preservar os acervos ao alterar vínculos.

- A Biblioteca tem prateleira de recentes, busca no acervo e acesso aos Códices arquivados. O Códice abre na Visão geral do projeto com a coleção efetiva identificada no cabeçalho. A Consulta rápida leva ao Códice completo e **Retomar capítulo** devolve à posição registrada na sessão.
- Impeccable orientou a pesquisa e a comparação de duas composições. O usuário aprovou A para Biblioteca, Visão geral e Enciclopédia e B para Linha do tempo e Modelos. A aplicação foi inspecionada em claro e escuro, em 800 × 600 e 1440 × 900. Retirados o mapa, WebGL e a preferência de qualidade do seletor. Mantido o menu compacto para troca de contexto dentro do Códice.
- C03 v2 admite exatamente um livro, série ou universo no IPC, com perfil obrigatório. O URL mantém o projeto de entrada. O banco resolve o acervo efetivo e reúne fichas e eventos na mesma transação do novo vínculo. A confirmação apresenta o impacto quando há conteúdo. As fichas homônimas continuam distintas e o material compartilhado fica no acervo anterior após a desvinculação.
- A migração `20261226020000_codex_series_scopes.sql` preserva IDs, proveniência disponível, referências de capítulos e ordem interna por volume. A restauração de backup legado foi testada com SQLite em staging. Dados já promovidos por versões anteriores podem não trazer proveniência por volume.
- Escopo de revisão em `src/components/{library,codex,books}`, `src/hooks`, `src/lib/{api,codex,worldbuilding,data}`, `src-tauri/src/{domain,repositories,services}` e testes. Sem dependência nova. Os contratos e a decisão arquitetural estão documentados em `docs/ux/ciclo-2/contratos.md`, `docs/codex-data.md` e ADR 0003.
- Execução inicial de `python3 scripts/ai_checks.py verify --scope all` passou em governança, TypeScript, ESLint, 122 testes Vitest, check:ui, build, fmt, cargo check e 90 testes Rust, com 4 ignorados. A prova de restauração legada, isolamento, cancelamento e mudança de vínculo usa somente dados sintéticos.
- Bateria final estática, Chromium e Firefox, com dados sintéticos. 174 casos passaram, incluindo Biblioteca, Códice, arraste C01/C02, editor, cancelamento por Escape no impacto e retorno ao capítulo. Duas referências da Biblioteca foram revistas no tema claro e escuro antes de atualizar. Capturas em `/tmp/mbw13v2/galeria.html`.
- Próxima ação. Homologar WebView2 com banco isolado e preparar integração à `develop` após autorização Git. O build manteve o aviso de tamanho de chunk. Consultar o [contrato C03](docs/ux/ciclo-2/contratos.md) antes de consumir o novo escopo nas fases seguintes.

### Abertura do Tauri em desenvolvimento

O log local apontou que SQLx recusava a migração `20261226020000` depois de uma edição em um arquivo já aplicado. Restaurado o SQL com checksum igual ao registrado. A comparação de metadados em modo somente leitura confirmou os 14 checksums do banco instalado. O build do Tauri agora acompanha mudanças no diretório de migrações e há teste de regressão para o checksum publicado. Nenhuma alteração foi feita diretamente no banco do usuário.

`python3 scripts/ai_checks.py verify --scope native` passou em formatação, compilação e 91 testes Rust, com 4 ignorados.

## Histórico · Seletor espacial substituído pelo C03 v2 · 26/12/2026

Objetivo e aceite. Explorar o mapa A, aproximar o mundo B e entrar no
Estúdio por mouse ou teclado. Buscar por títulos vinculados mantendo o
escopo C03. Permitir desligar o 3D e preservar a câmera ao retornar.

- Decisão registrada em [design frontend](docs/frontend-design.md). O mapa
  substitui o carrossel descrito no registro inicial abaixo. Sem nova
  dependência, rota, migração ou alteração no IPC nesta revisão.
- Escopo em `src/components/codex/worlds/`, `useMapCamera`,
  `useCodexWorldsDirectory`, `useCodexWorldPreview`, `useGlobe3D`,
  `useBook3DRotation`, `useSpaceBackdrop`, `codexMap.ts`, `spaceShader.ts`,
  `CodexWorkspace`, preferências de qualidade e testes.
- Impeccable. Comparação das composições com dados sintéticos em 800 × 600
  e 1440 × 900, temas claro e escuro. Revisão visual do mapa, foco e capa
  identificou sobreposição em janela baixa e fundo de hover sobre o planeta.
  Ajustados ângulos das órbitas, realce e densidade estelar. Capturas locais
  temporárias em `/tmp/mbw13-estudos/new-*.png`.
- Chromium com WebGL por software em 1440 × 900. Na amostra inicial houve
  18 desenhos de fundo e 18 do globo em 2,2 s de repouso. Na revisão houve
  zero chamadas WebGL no mesmo intervalo. O arraste de oito passos produziu
  oito desenhos em movimento normal e reduzido e manteve a rota.
- Verificação local com dados sintéticos em 26/12. Frontend passou com
  TypeScript, lint, 128 testes, check:ui, build (aviso de chunk JS acima
  de 500 kB) e teste do auxiliar WebDriver. Rust passou em fmt, check e
  88 testes de biblioteca, com 4 ignorados. Governança e diff verificados
  separadamente. Em Chromium e Firefox, 70 casos passaram em worldHub,
  codex, codexCatalog, panelWorkspaces e adaptiveCatalog. Após o ajuste
  de retorno da câmera, worldHub passou novamente em 16 casos, incluindo
  axe nos dois temas. Os totais das baterias se sobrepõem.
- Pendências. Medir GPU, consumo e estabilidade no Windows/WebView2 com
  acervo sintético grande. O ensaio de navegador não valida persistência
  desktop. Nenhum commit, push ou PR nesta revisão.

## Entregas implementadas (C03 v1)

- **Migração SQLite e Rust:**
  - `src-tauri/migrations/20261226010000_create_codex_types_and_favorites.sql`
    (`codex_entity_types` + colunas `entity_type_id` e `is_favorite` em
    `codex_entities` + índices).
  - 11 tipos iniciais de sistema criados de forma idempotente por perfil
    (`character`, `location`, `organization`, `species`, `culture`, `religion`,
    `language`, `object`, `magic_system`, `technology`, `lore`), protegidos
    contra exclusão.
  - 5 comandos Tauri novos (`list_codex_entity_types`,
    `create_codex_entity_type`, `update_codex_entity_type`,
    `delete_codex_entity_type`, `toggle_codex_entity_favorite`), bloqueio de
    remoção de tipo em uso sem remapeamento transacional e bloqueio de favorito
    em escopos arquivados.
- **Frontend, IPC e espelho browser:**
  - Contratos/APIs tipados (`src/types/codex.ts`, `src/lib/api/codex.ts`,
    `src/lib/codex/types.ts`, `src/lib/codex/browser.ts`,
    `src/lib/codex/storage.ts`, `src/lib/data/codexResources.ts`).
  - Hooks e utilitários (`useCodexHub`, `useCodexCreate`, `useCodexTabs`,
    `useCodexEntityTypes`, `useCodexOverviewData`, `useCodexTypeForm`,
    `codexHub.ts`).
  - Navegação local (`Enciclopédia`, `Visão geral`, `Linha do tempo`,
    `Modelos e tipos`), aba padrão **`Todos`** com agregação de tipos legados e
    personalizados, busca normalizada sem acentos, filtro de favoritos e estado,
    persistência de preferências por contexto em `sessionStorage`, criação de
    universo vazio pela Visão geral, CRUD de tipos personalizados com
    remapeamento obrigatório ao excluir e retorno da ficha preservando `Todos` e
    posição.
  - Correção de teclado nas abas (`useCodexTabs.ts` + `CodexTypeTabs.tsx`):
    leitura de `data-kind` em vez do vetor fixo de 3 tipos, suportando `Todos` e
    tipos personalizados, com setas verticais e horizontais.
- **Reestruturação como Estúdio de Mundo (desacoplado da Biblioteca):**
  - Casca dedicada em `codexStudio.module.css` (sem depender de
    `panelWorkspace.module.css`), preservando a identidade editorial de
    `DESIGN.md` e a moldura global (48 px TitleBar, 48/216 px Sidebar).
  - Novo trilho lateral próprio (`CodexStudioRail.tsx`, `248px` em desktop,
    recolhível em `@container codex-studio (max-width: 860px)`): seletor de
    Universo/Livro, navegação vertical de seções (`Estúdio`) e lista vertical de
    tipos com contagens exibida **somente** na vista `Enciclopédia`.
  - Cabeçalho contextual (`CodexHeader.tsx`) com título da seção e ação primária
    **`+ Nova ficha`** fixa na `Enciclopédia`.
  - Barra horizontal (`CodexEncyclopediaToolbar.tsx`) com busca inline sempre
    acessível, `Favoritos`, `Filtrar por status`, `Limpar` exibido apenas com
    filtro ativo e alternador Grade/Lista.
  - Novos cartões editoriais compactos (`CodexCatalogCard.tsx` +
    `codexCatalog.module.css`): sem cartão tracejado gigante `"Nova ficha"` e
    sem banner 4:3 vazio de monograma; chip de tipo único, estrela no canto,
    miniatura lateral `56×68` apenas quando houver retrato e modo lista em faixa
    única de alta densidade (`40×40`).
  - Rótulos de família traduzidos para português em `CodexTypeCard.tsx`
    (`Personagem`, `Lugar`, `Conceito` via `codexLabels`).
  - **Linha do tempo integrada ao Estúdio de Mundo:** `/codex/timeline` movida
    para dentro de `<CodexLayout>` (`AppRoutes.tsx` e `AppShell.tsx`
    `isStudio`), compartilhando exatamente o mesmo `CodexStudioRail`, seletor
    de contexto, `CodexHeader` e enquadramento edge-to-edge de `Enciclopédia`,
    `Visão geral` e `Modelos e tipos`. `TimelineToolbar.tsx` removido e
    `timeline/Main.tsx` simplificado com botão **`+ Novo evento`** alinhado à
    direita (oculto em universos arquivados).
  - **Histórico do seletor anterior à revisão A + B (Observatório + Globo 3D
    Procedural) em `/codex`, breadcrumbs `Códice > Estúdio` e seletor
    pesquisável:**
    - `/codex` sem `universeId`/`bookId` abre `CodexWorldsDirectory.tsx` **sem
      menu lateral interno do Códice** (menu global intacto), mantendo todos os
      deep links (`/codex?universeId=...`, `/codex/sheet?...`,
      `/codex/timeline?...`, `/codex?view=overview`) intactos.
    - **Topo centralizado** (`CodexWorldsTopBar.tsx`): `Códice`, `+ Novo
      universo`, barra de pesquisa em pílula centralizada e filtros abaixo
      (`Todos` / `Universos` / `Avulsos` + `Arquivados`).
    - **Fundo espacial WebGL procedural e transições de entrada (`640ms`)**
      (`spaceShader.ts` + `useSpaceBackdrop.ts` +
      `WorldAtmosphereBackdrop.tsx`, sem dependências externas, fallback Canvas
      2D e pausa em `prefers-reduced-motion: reduce`): plano galáctico inclinado
      com nebulosa FBM de 4 oitavas com *domain warping*, faixas de poeira,
      campo estelar em 4 camadas de paralaxe (incluindo estrelas de difração em
      4 pontas), tingimento determinístico por `globeSeedForWorld(id)` no tema
      escuro e nebulosa em aquarela com pontos celestes no tema claro. Durante a
      abertura (`data-entering="true"`), o espaço aplica zoom/warp radial.
    - **Palco central** (`CodexWorldStage.tsx` + `CodexWorldStageActions.tsx` +
      `CodexWorldStageDetails.tsx` + `useCodexWorldPreview.ts`): botões
      `Anterior`/`Próximo` flanqueando o **Globo 3D procedural WebGL**
      (`WorldGlobe3D.tsx` + `useGlobe3D.ts` + `globeShader.ts`, `300×300`, 5
      paletas determinísticas por `id`, arrastável com inércia, fallback Canvas
      2D) para **Universos**, ou **livro 3D interativo em capa dura**
      (`WorldBook3D.tsx` + `useBook3DRotation.ts`, 6 faces CSS 3D `176×264×32`
      com capa articulada `bookFrontHinge`, folha de rosto interna
      `bookInnerPage`, guarda creme `bookFaceFrontInner`, lombada com título
      vertical, contracapa emoldurada, páginas empilhadas, sombra suave, balanço
      contínuo entre lombada e páginas e arraste 360° com inércia) para
      **Livros avulsos**. Ao acionar qualquer link do palco ou duplo clique no
      dock (com `prefers-reduced-motion: no-preference`), o universo executa
      mergulho no planeta com rotação acelerada e warp espacial; o livro
      alinha-se de frente, abre a capa pela lombada (`-158deg`) e faz zoom na
      folha de rosto interna com véu radial suave (`::after`, `640ms`).
    - **Dock centralizado abaixo** (`CodexWorldsDock.tsx`): cartões com
      mini-esfera sombreada na paleta real de cada universo (ou ícone de livro);
      clique seleciona no palco, duplo clique abre o Estúdio.
    - **Breadcrumbs na TitleBar** (`useTitleBarCrumbs.ts`): `/codex` →
      `Códice`; `/codex?universeId|bookId|view=...` → `Códice > Estúdio`;
      `/codex/timeline` → `Códice > Estúdio > Linha do tempo`.
    - **Seletor pesquisável (`CodexContextSwitcher.tsx` +
      `CodexContextPopover.tsx`):** substitui o `<select>` nativo no trilho do
      Estúdio e na navegação lateral da Ficha por popover pesquisável agrupado
      (`Universos` / `Livros avulsos`), com rolagem própria, `Escape`/clique
      fora e atalho **`Todos os mundos`** protegido contra descarte de rascunho.

## Verificações executadas

- `python3 scripts/ai_checks.py verify --scope native`: aprovado (**88 passed,
  0 failed, 4 ignored** — código Rust/SQLite inalterado após a reestruturação
  visual).
- `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc`,
  `eslint --max-warnings=0`, **127/127** Vitest em 31 arquivos incluindo
  `globeShader.test.ts` e `spaceShader.test.ts`, `check:ui` com todos os
  `.tsx <= 70` linhas, `vite build`, **4/4** webdriver).
- `impeccable detect --json --changed`: **0 erros** (advisories apenas de
  `border-radius` fora do token único `8px` e tons atmosféricos).
- Playwright (`dist-e2e`, porta `32571`, Chromium + Firefox):
  - Matriz pré-livro-3D (`worldHub`, `codex`, `codexCatalog`,
    `adaptiveCatalog`, `panelWorkspaces`, `codexTimelineLayout`,
    `historyNavigation`, `titlebar`, `interactionCoverage`, `uiVisual`):
    **160/162 aprovados** na primeira passagem (4 ignorados, apenas `aria-label`
    `"Caminho contextual"` em `worldHub.spec.ts:7`).
  - Matriz pós-espaço-WebGL e animações de entrada (`worldHub`, `codex`,
    `titlebar`, `interactionCoverage`): **136/136 aprovados** em Chromium e
    Firefox. **Zero baselines de imagem alterados.**
- Inspeção visual em `docs/testes/fase-13-central/` (gitignored): capturas
  WebGL (`hasWebGL: true`, `0` erros de console) inspecionadas em repouso
  (`studio-worlds-space-universe-dark/light.png`,
  `studio-worlds-space-book-dark/light.png`) e meio de transição (`~300ms`:
  `studio-worlds-enter-universe.png` e `studio-worlds-enter-book.png`),
  confirmando nebulosa volumétrica, difração estelar, abertura da capa sem
  z-fighting e mergulho no planeta.
- **Pendente:** validação nativa no desktop Windows/WebView2 e commit/PR/merge
  (aguardando autorização explícita do usuário).

---

# Auditoria e correção · Movimento C01 v1.1 + Drag and Drop com `@dnd-kit/react`

Data: 25/12/2026. Integrado em `develop` via **PR #142**
(`b58e0db306dec0de4a7b50ca115092e43d656c34`). Branch
`fix/ux-11-12-motion-dndkit` criada na raiz principal a partir de `develop`
(`d3c138f`) para validação direta em `npm run tauri dev`.

## Achados da auditoria

- **Fase 11 (Movimento):** 89 `<button>`/`<Link>` crus sem `data-motion` nem
  `hover:` explícito; respostas ópticas muito discretas; variantes `tab`/`filter`
  não conectadas às abas/filtros reais.
- **Fase 12 (Arraste):** a entrega anterior usava motor manual de Pointer Events
  sem `DragOverlay` nem projeção visual em coluna de destino no Quadro de Trama.

## Correções aplicadas

- Instalados `@dnd-kit/react@0.5.4` e `@dnd-kit/helpers@0.5.4` (autorização
  explícita do usuário).
- **Quadro de Trama (`ChapterPlotBoard`):** migrado para `DragDropProvider` +
  `useDroppable` (`SortablePlotColumn`) + `useSortable` (`SortablePlotItem`) +
  `DragOverlay` + `move()` (`usePlotBoardDnd`), projetando cartões em tempo real
  inclusive em colunas vazias, preservando foco no `<select>` de status via
  `restoreSelectFocus` e mantendo `ChapterPlotBoard.tsx` em 69 linhas.
- **Grade de capítulos (`ChaptersGrid`) e lateral do editor (`EditorSidebar`):**
  migrados para `useSortableListDnd` + `DragDropProvider` + `DragOverlay` +
  `move()`, com `resetKey` ao cancelar/reverter após erro e restauração segura
  de foco na alça via `useEffect([resetKey])`.
- **Biblioteca (`LibraryContent`):** mantido `useLibraryDrag` para drops entre
  coleções e breadcrumbs, adicionada prévia flutuante `DragFloatingPreview`.
- **C01 v1.1 (`interactions.css`):** fallback universal para controles crus,
  sombra/elevação óptica mais perceptível por variante (`primary`, `secondary`,
  `outline`, `danger`, `nav`, `back`, `forward`, `expand`, `toggle`, `tab`,
  `filter`, `card`, `thumb`), `[data-dnd-card="true"]` separado do
  `[data-dnd-overlay]` externo do `@dnd-kit/react` (evitando sobrescrever o
  `transform` inline) e `data-motion` conectado em `LibraryTypeFilter`,
  `LibraryViewToggle`, `BookSectionTabs`, `SettingsTabs`,
  `ChaptersSectionHeader` e `CategoryTabs`.

## Verificações executadas (browser / fixtures sintéticas)

- `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc`,
  `eslint --max-warnings=0`, **119/119** Vitest em 28 arquivos, `check:ui` com
  todos os `.tsx <= 70` linhas, `vite build`, **4/4** webdriver).
- `python3 scripts/ai_checks.py verify --scope governance`: aprovado (**26/26**
  testes Python, metadados, links e versão `0.2.0-beta.1`).
- Playwright (`dist-e2e`, porta `32571`, **16 suítes / 192 testes** em
  Chromium + Firefox):
  - Matriz completa inicial: **184 aprovados, 4 falhas, 4 ignorados** (falhas
    apenas em `bookWorkspace` e `editorChrome`, corrigidas em seguida).
  - Revalidação pós-correção (`bookWorkspace`, `editorChrome`, `liveReorder`):
    **42/42 aprovados** em Chromium + Firefox (**57,8 s**).
  - `uiVisual`: **4/4 aprovados** sem alteração de baselines.
- Inspeção visual do `DragOverlay` corrigido (`docs/testes/fase-11-12-dndkit/grid-drag-overlay.png`,
  gitignored): vizinho deslocado, placeholder tracejado e cartão flutuante
  nítido com rotação de `1deg` e sombra elevada.
- **Pendente:** validação nativa no desktop Windows/WebView2 e commit/PR/merge
  (aguardando autorização).

---

# Ciclo de UX 2 · Rodada 2 · Central de mundo e estúdio de capas

Estado **em preparação**. A rodada 1 foi integrada em `origin/develop` na ordem
prevista, [fase 11 (#139)](https://github.com/rafaelpacinii/my-book-writer/pull/139)
e [fase 12 (#140)](https://github.com/rafaelpacinii/my-book-writer/pull/140).
A base mínima da rodada 2 é `6e1560ffb63c0af8c6d616a4eeda117138141cc5`.
Conferir a ponta atual de `develop` e registrar o mesmo SHA nas duas frentes antes
de criar ou retomar as árvores irmãs.

## Frentes e critérios de aceite

| Frente | Responsável e branch proposta | Aceite |
| --- | --- | --- |
| [13 · Central de mundo](docs/ux/ciclo-2/13-central.md) | Codex · `feature/worldbuilding-13-hub` | C03 resolve um único contexto de livro ou universo por perfil. Duas obras de Aurora compartilham o catálogo. A avulsa e o segundo perfil ficam isolados. O universo vazio aceita ficha e o arquivado permanece consultável. A vista Todos reúne tipos legados e personalizados e preserva filtros, posição e retorno à ficha. |
| [19 · Estúdio de capas](docs/ux/ciclo-2/19-capas.md) | Antigravity · `feature/covers-19-studio` | C05 e C09 preservam original, proporção, enquadramento e camadas ao reabrir. Cancelar conserva a capa anterior e evita registros definitivos em livro novo. Restaurar backup em perfil sintético e verificar inclusão opcional da capa em PDF, EPUB e DOCX. |

## Preparação e ordem de integração

- **Primeiro lote do Codex** · Inventariar tipos, escopos, rotas legadas, permissões
  e promoção de fichas. Especificar C03 v1, com uma matriz de tipos e capacidades
  e fixtures de Aurora, obra avulsa, universo vazio, arquivo e segundo perfil.
  Usar C01 e C02 do `develop`.
- **Primeiro lote do Antigravity** · Inventariar entradas de capa em Novo livro,
  Configurações e Biblioteca. Entregar propostas de C05 e C09, com manifesto de
  ativos, ciclo dos temporários, revisão da receita e casos de restauração.
- **Reserva conjunta** · Codex coordena rotas, registro de comandos Tauri, IPC,
  dependências, backup e sequência de migrações. A última migração da base
  observada é `20261224020000_create_worldbuilding_links_goals_timeline.sql`.
  Registrar nomes, prefixos livres e tabelas afetadas no canal local antes do
  primeiro SQL. Integrar os dados comuns da 13 primeiro, depois a 19, e validar
  o backup conjunto com originais, receitas e compatibilidade legada.
- **Planejamento visual** · Aplicar Impeccable conforme o
  [acordo de trabalho](docs/ux/ciclo-2/coordenacao.md). Para novas superfícies,
  apresentar referências verificadas e duas composições com dados sintéticos.
  Enquanto a direção visual é escolhida, avançar nos contratos e testes independentes.
- **Próxima ação** · A árvore principal está em `develop` no SHA `6e1560f`,
  com os registros das fases 11 e 12 conciliados e o manual local preservado.
  Atualizar as reservas no canal de coordenação e iniciar 13.1 e 19.1 em árvores
  separadas.

## Evidência herdada e verificação planejada

- **Rodada 1** · C01 e C02 integrados. A regressão combinada registrou 186
  aprovados e 4 snapshots ignorados no Firefox. A correção final de altura dos
  cartões registrou 26/26 nos dois motores. Dois casos de desfazer no Chromium
  também falharam na base da fase 11. A homologação em Windows/WebView2 com
  perfil sintético continua pendente.
- **Rodada 2** · Executar os checks dos escopos afetados. Cobrir navegador em
  Chromium e Firefox, Rust/SQLite com migração de uma base sintética e
  restauração em perfil descartável. Registrar testes de desktop separadamente
  e repetir as jornadas de catálogo e capa no SHA integrado. Casos e filtros
  estão nas fichas de cada fase. A rodada 2 ainda não tem resultados de aplicação.

---

# Rodada 0 e 1 · Codex · fase 12 · 25/12/2026

Base a5c9b550e2945658d1fc6fb76513f00ad797ace3. R05 e R01, BR-001–004 e 007.
Modo Operate. O escritor pega a alça de Cena 1, cruza um vizinho ou estágio,
confere o encaixe e confirma uma vez ou cancela sem escrita. Reutilizar cartões,
menus e cores aprovados. Testar lista, grade, borda, vazio, filtros, falha,
teclado, foco e reabertura. Controle externo da projeção, C01 interno da 11.
12.1 · Avaliar dnd kit somente em sandbox temporária sem alterar dependências
do produto. Exigir colisão por metade, Escape, foco e operação local sob CSP.

- **12.1** · Inventário real dos gestos e IPCs, prova de lista/grade e escolha de Pointer Events após a colisão antecipada do dnd kit. C02 v1 publicado no registro local e em [implementação e contrato](docs/ux/ciclo-2/12-c02-implementacao.md).
- **12.2–12.5** · Projeção por IDs e alça, confirmação única, teclado, Escape, foco, scroll de borda, recuperação, volumes e mudança de coleção, manuscrito, editor e quadro. O quadro marca o estágio durante o gesto e realoca o cartão após confirmar. C01 v1 recebido com a mesma base e aplicado nos TSX reservados.
- **Verificação isolada** · 12/12 provas Playwright da fase no Chromium e Firefox, incluindo geometria antes de soltar, 0 escritas durante o gesto, falha, recarga, vazio, redução de movimento, rolagem, seleção de texto e drop de capa. 119 Vitest, 4 testes Node WebDriver, 26 governança, TypeScript, lint, estrutura e build aprovados. Cargo fmt/check aprovados e suíte Rust/SQLite com 87 aprovados e 4 ignorados. WebView2 Windows segue pendente.
- **Verificação combinada** · Cópia descartável da base comum com a 11 aplicada antes da 12. Playwright Chromium e Firefox com 186 aprovados, 0 falhas e 4 snapshots do Chromium ignorados no Firefox. O teste C01/C02 passou nos dois motores. Nenhum baseline atualizado. Repetir no SHA após integração no Git.
- **Verificação para o PR #140** · No checkout sobre o merge da fase 11, a suíte ampliada identificou diferença de altura entre o cartão de criação e os cartões da Biblioteca. Os contêineres agora ocupam a célula inteira e as suítes `libraryCreationPanel` e `liveReorder` passaram 26/26 em Chromium e Firefox com a correção.
- **Revisão renderizada** · Claro 1440 × 900 e escuro 800 × 600. Capturas em `docs/testes/fase-12/`. Vizinho mudou de x=354 para x=90 em claro e de x=431 para x=76 em escuro durante gesto. A largura do documento ficou igual à da janela. Revisão ajustou o realce para preservar legibilidade e a releitura após falha para manter o foco. O instrumento de alinhamento abriu a prévia sem a massa sintética e não encontrou o alvo. A geometria mensurada veio de Playwright com fixture.
- **Rodada 2** · Pontos de coordenação de rotas, IPC, dependências, pacote de backup e migrações registrados junto ao C02. Sem implementação da fase 13.

---

# Ciclo de UX 2 · Fase 11 · Movimento global e feedback de interação (C01 v1)

Data: 25/12/2026. Branch `feature/ux-11-motion` em worktree irmão
(`/home/rafael/dev/projetos/pessoais/my-book-writer-ux-11`), base verificada
`a5c9b550e2945658d1fc6fb76513f00ad797ace3` (`origin/develop`, mesmo SHA do Codex
na Fase 12). Porta de prévia dedicada: `32571`.

## Objetivo e critérios de aceite

- Entregar o contrato **C01 v1** (tokens, variantes `data-motion`, seletores de
  suspensão durante arraste C01 ↔ C02, foco visível, pressão, desabilitado,
  toque e movimento reduzido) em todas as 17 rotas nomeadas.
- Preservar geometria da barra superior (`48 px`), menu lateral (`48 / 216 px`),
  paleta, tipografia e todos os baselines visuais de repouso (`uiVisual`).
- Respeitar a fronteira com o Codex (Fase 12): não editar hooks/TSX de alvos
  arrastáveis reservados (`BookCard`, `CollectionCard`, `LibraryBreadcrumbs`,
  `LibraryCrumbMenu`, `SeriesBookGrid`, `ChapterCard`, `books/detail/Main`,
  `EditorSidebar`, `EditorSidebarItem`, `liveReorder.spec.ts`).

## Inventário recontado (lote 11.1, checkout `a5c9b55`)

- **17 rotas nomeadas** em `src/routes/AppRoutes.tsx`: `/`, `/auth`, `/home`,
  `/library`, `/settings`, `/books/new`, `/books/view`, `/books/editor`,
  `/books/export`, `/books/front-matter`, `/books/preview`, `/books/settings`,
  `/books/versions`, `/codex`, `/codex/sheet`, `/codex/editor`, `/codex/timeline`.
- **215 arquivos `.tsx`** em `src/components/` contêm controles interativos
  (`auth`: 6, `books`: 102, `codex`: 45, `home`: 4, `library`: 23, `settings`: 8,
  `shared`: 20 incl. `WindowControls.tsx` [nativo/SO], `ui`: 7).
- **Ocorrências:** 260 `<button>`/`<Button>`, 81 `<input>`/`<Input>`/`<Checkbox>`,
  57 links (`<a>`/`<Link>`/`<NavLink>`/`<LinkButton>`), 251 `onClick`,
  27 `<select>`/`<Select>`, 8 `<textarea>`, 6 `<summary>`, 4 `role` explícitos.
- **Lacunas encontradas e corrigidas:** `transition-all` em `src/components/ui/Card.tsx`
  (0 em CSS); transforms de `:hover` sem guarda `@media (hover: hover) and (pointer: fine)`
  em `workspace.css`, `libraryRecentBooks.module.css` e `codexCatalog.module.css`;
  ausência de suspensão de elevação durante `[data-drag-active="true"]` /
  `[data-dragging="true"]`; `:focus-visible` e `interactions.css` sem papéis ARIA
  (`button`, `link`, `tab`, `menuitem`, `option`, `switch`, `checkbox`, `radio`,
  `combobox`, `summary`); ausência de `data-motion` nas primitivas e moldura.

## Escopo afetado

- `src/components/shared/interactions.css` (C01 v1 completo: tokens, sombras
  semânticas com `var(--app-chrome)` no escuro, variantes `[data-motion]`,
  pressão discreta, suspensão C01 ↔ C02, `[data-drop-active="true"]`, entrada
  de painéis/menus/diálogos e `@media (prefers-reduced-motion: reduce)`).
- `src/styles/globals.css` (`:focus-visible` estendido aos papéis ARIA).
- `src/components/ui/`: `buttonStyles.ts`, `Button.tsx`, `LinkButton.tsx`,
  `Card.tsx`, `Input.tsx`, `Checkbox.tsx`, `select.css`, `Modal.tsx`.
- Moldura e estilos locais: `TitleBarHistory.tsx`, `TitleBarNav.tsx`,
  `TitleBarSidebarToggle.tsx`, `SidebarNavLink.tsx`, `SidebarThemeToggle.tsx`,
  `SidebarUserProfile.tsx`, `ActionPopover.tsx`, `titlebar.css`, `sidebar.css`,
  `book-object.css`, `workspace.css`, `libraryRecentBooks.module.css`,
  `codexCatalog.module.css`, `editorChrome.module.css`,
  `SheetHeaderSummary.tsx`, `SheetGalleryPreview.tsx`.
- Teste novo: `src/tests/e2e/interactionCoverage.spec.ts`.
- Documentação: `docs/frontend-design.md`, `TASK.md`.

## Matriz de cobertura e casos dependentes da Fase 12

- **Cobertos em navegador (C01 aplicado + testado):** primitivas `ui/*`, moldura
  global (`48 px` / `48 px` / `216 px`), links/breadcrumbs, diálogos, popovers,
  `/`, `/auth`, `/home`, `/library` (incl. suspensão simulada via
  `body[data-drag-active="true"]`), `/settings`, `/books/new`, `/books/view`,
  `/books/settings`, `/books/front-matter`, `/books/preview`, `/books/export`,
  `/books/versions`, `/books/editor`, `/codex`, `/codex/sheet` (miniaturas
  `data-motion="thumb"`), `/codex/timeline`.
- **Pendentes de verificação conjunta após integração da Fase 12:**
  - Hover real durante arraste ativo em `BookCard`, `CollectionCard`,
    `SeriesBookGrid`, `ChapterCard`, `EditorSidebarItem` e `LibraryBreadcrumbs`.
  - Aplicação pelo Codex dos atributos `data-motion="card"` (superfície interna)
    e `data-motion="handle"` (alça) nos TSX reservados e confirmação de zero
    concorrência pelo `transform` externo de `[data-drag-id]`.
  - Verificação de `Escape` restaurando ordem, foco e hover em seguida.
- **Controlados pelo SO / desktop (fora do escopo CSS web):** botões nativos
  de janela em `WindowControls.tsx`, barra de rolagem do SO, picker nativo
  fora de `@supports (appearance: base-select)`.

## Necessidades de ativos (C05) e persistência (C09) para a Fase 19

*(Apenas levantamento para reserva com Codex — nada da Fase 19 foi implementado.)*

- **Ativos (C05):** importação validada (PNG/JPEG/WebP), assinatura/bytes,
  dimensões, orientação e limite de memória antes de decodificar; armazenamento
  do original separado da imagem renderizada e miniaturas descartáveis;
  contagem de referências para não remover original compartilhado; área
  temporária limpa ao cancelar criação de livro novo.
- **Persistência (C09):** projeto de capa versionado (revisão esperada, formato
  físico largura×altura e unidade, modo preencher/ajustar, fundo, recorte/zoom/
  rotação/espelhamento/ajustes normalizados, camadas de imagem/texto/formas/
  molduras/degradês ordenáveis via C02); renderização assíncrona com descarte
  de saída atrasada; inclusão opcional da capa frontal (padrão desligado) nas
  exportações PDF/EPUB/DOCX; inventário de ativos e receitas incluído no pacote
  `.mbwbackup` e validado em restauração legada.

## Verificações executadas (browser / fixtures sintéticas)

- `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc --noEmit`,
  `eslint src --max-warnings=0`, **119/119** Vitest em 28 arquivos,
  `npm run check:ui` com todos os `.tsx <= 70` linhas, `vite build` e **4/4**
  testes webdriver).
- `python3 scripts/ai_checks.py verify --scope governance`: aprovado (**26/26**
  testes Python, metadados, links e versão `0.2.0-beta.1` alinhados).
- Playwright (`dist-e2e`, porta isolada `32571`, suítes `uiHover`, `uiMotion`,
  `uiSidebar`, `titlebar`, `uiVisual`, `uiStates`, `workspaceChrome`,
  `interactionCoverage`): **60 aprovados, 0 falhas, 4 ignorados** (os 4
  snapshots exclusivos de Chromium pulados no Firefox) em **Chromium + Firefox**,
  incluindo `uiVisual` (4/4 sem alteração de baselines).
- Revisão visual Impeccable (`docs/testes/fase-11-movimento/`, gitignored):
  6 capturas inspecionadas (Início e Biblioteca, claro e escuro, `1440×900` e
  `800×600`). Detector `impeccable detect --json --changed`: 0 erros; os 3
  advisories `#000000` em `interactions.css` foram substituídos por
  `var(--app-chrome)`.
- **Não validado neste ambiente:** aplicativo desktop Tauri/WebView2 real no
  Windows, escalas de DPI reais, IME do SO e hover/arraste integrado com a
  Fase 12 (ainda em paralelo).

---

# Ciclo de UX 2 · Coordenação das fases 11–22

25/12/2026 · Planejamento sobre `develop` em `a5c9b55`. O [manual compartilhado](docs/ux/ciclo-2/README.md)
distribui os dez requisitos essenciais entre Codex e Antigravity. O escopo desta entrega
é documental. A Fase 10 e seu histórico permanecem abaixo.

- **Aceite** · Cada pedido tem fases, responsável, dependências, contratos, testes e evidência esperada. Dois prompts iniciam a primeira rodada em árvores separadas.
- **Decisão** · Usar Impeccable em todas as mudanças visuais. Antigravity assume movimento e Codex assume arraste. Integrar 11 antes de 12 e verificar os dois gestos juntos.
- **Escopo** · Instruções dos agentes, índices de documentação, acordo, contratos, planos por fase e prompts em `docs/ux/ciclo-2/`.
- **Verificação documental** · Governança (26 testes) e `git diff --check` aprovados. Conferidos os links locais dos 17 capítulos e filtros de suítes existentes. No HTML local em `docs/testes/`, navegação e cópia com área de transferência simulada passaram no Chromium a 320 e 1440 px em claro e 800 px em escuro. Checks da aplicação não se aplicam a esta entrega.
- **Passagem histórica** · Este planejamento abriu a rodada 0. O estado atual
  e a próxima ação ficam no bloco da rodada 2 no início deste arquivo.

---

# Fase 10 · Revisão integrada, acessibilidade e fechamento de UX

Data: 25/12/2026. Branch `feature/ux-10-validacao` a partir de `origin/develop`
(`6ec7090`), reunindo todas as fases da reformulação de UX integradas em
`develop`: Fase 4 (catálogos), Fase 5 ([PR #133](https://github.com/rafaelpacinii/my-book-writer/pull/133)),
Fase 7 ([PR #134](https://github.com/rafaelpacinii/my-book-writer/pull/134)),
Fase 6 ([PR #135](https://github.com/rafaelpacinii/my-book-writer/pull/135)),
Fase 9 ([PR #136](https://github.com/rafaelpacinii/my-book-writer/pull/136)) e
Fase 8 ([PR #137](https://github.com/rafaelpacinii/my-book-writer/pull/137)).
Worktrees temporários antigos (`my-book-writer-ux-07`, `my-book-writer-ux-09`)
removidos com segurança.

## Ajustes integrados resolvidos na Fase 10

- **Acessibilidade WCAG 2.1 AA na moldura global:** marcado o avatar de iniciais
  (`HD`) com `aria-hidden="true"` em `src/components/shared/SidebarUserProfile.tsx`
  e `src/components/shared/ProfileAvatarButton.tsx` (e substituído `transition-all`
  por `transition-shadow duration-150`), eliminando o achado
  `label-content-name-mismatch` registrado na Fase 6 sem alterar pixels nem
  nomes acessíveis.
- **Breadcrumb com alias legado `?id=`:** `src/hooks/useTitleBarCrumbs.ts`
  passou a resolver `searchParams.get("id")` na rota `/books/view`, exibindo o
  título real da obra em vez de `"Livro"` genérico.
- **Jornadas integradas J1–J9:** adicionada a suíte
  `src/tests/e2e/phase10Journeys.spec.ts` cobrindo primeira abertura offline até
  retomada, biblioteca → livro → reordenação, trama POV → aparições no Códice,
  rascunhos independentes + galeria + modelo, configurações → páginas iniciais →
  prévia → isolamento de falha de PDF em exportação, modal de restauração de
  backup (BR-012) e auditoria `axe-core` WCAG 2.1 AA em `800×600`, `1440×900` e
  `1920×1080` nos temas claro e escuro.

## Verificações completas executadas (`verify --scope all` + suíte Playwright integral)

- **Governança (`verify --scope governance`):** aprovado (**26/26** testes,
  metadados, links locais e versão `0.2.0-beta.1` alinhados).
- **Frontend (`verify --scope frontend`):** aprovado (`tsc --noEmit`,
  `eslint src --max-warnings=0`, **119/119** Vitest em 28 arquivos,
  `npm run check:ui` com todos os `.tsx <= 70` linhas, `vite build` e **4/4**
  testes webdriver).
- **Nativo Rust (`verify --scope native`):** aprovado (`cargo fmt --check`,
  `cargo check --locked`, `cargo test --locked --lib` com **87 aprovados, 0
  falhas, 4 ignorados** que requerem Chromium local preparado por
  `npm run pdf:prepare`).
- **Playwright completo (`dist-e2e`, porta `32551`, 50 arquivos `.spec.ts`):**
  **634 aprovados, 0 falhas, 4 ignorados** (os 4 snapshots exclusivos de
  Chromium/Linux em `uiVisual.spec.ts` pulados no Firefox) em **Chromium +
  Firefox**, incluindo `phase10Journeys.spec.ts` (10/10) e `uiVisual.spec.ts`
  (4/4 sem alteração de baselines).
- **`git diff --check`:** aprovado.

## Limites e pendências explícitas (Desktop / Windows / Release)

- **Não validado neste ambiente Linux:** execução no aplicativo desktop Windows
  real (WebView2 em escalas reais de 100%, 125% e 150%, controles nativos de
  janela, troca de monitor, IME real do sistema operacional, instalação NSIS e
  inspeção visual dos arquivos exportados em Microsoft Word / leitores EPUB
  comerciais). Esses itens permanecem registrados como aceite pendente de
  release Windows.

---

# Fase 8 · Escrita, consulta, revisão e versões (Opção A completa · 8.1 a 8.5)

Data: 25/12/2026. Branch `feature/ux-08-escrita` a partir de `6456d6c` (após
[PR #135](https://github.com/rafaelpacinii/my-book-writer/pull/135); Fase 9 já
integrada em `develop` via [PR #136](https://github.com/rafaelpacinii/my-book-writer/pull/136)).
[Plano da Fase 8](docs/ux/08-escrita.md). Escolha aprovada pelo usuário:
**Opção A** (ferramentas diretas na barra em largura ampla, `Mais` compacto em
janelas estreitas e estado de salvamento/modo de visualização no rodapé).
Nenhuma mudança no menu global, barra de título, rotas, IPC ou Rust.

- **8.1–8.3 (iniciados pelo Codex):** preservação de seleção, cursor, texto e
  retorno de foco em consultas ao Códice (`useCodexSelection`,
  `useMainEditorState`), barra de ferramentas direta na Opção A com `Mais`
  compacto (`EditorHeaderActions`, `EditorSecondaryActions`, `LayoutAction`,
  `EditorFooter`, `EditorFocusHeader`, `editorChrome.module.css`) e consulta
  rápida do Códice com identidade visual da Fase 7, `inert` em sobreposição
  estreita (`usePanelOverlay`) e `Escape` em camadas (`EditorQuickPeekPanel`,
  `QuickPeekIdentity`, `QuickPeekEntityList`, `QuickPeekSheetDetail`,
  `useQuickPeekCodex`).
- **8.4 (Revisão e versões — concluído pelo Antigravity):** proteção de
  sobreposição (`usePanelOverlay`) estendida aos painéis de Revisão e Histórico
  em larguras estreitas (`EditorWorkspace`); `Escape` em camadas em
  `ReviewDrawer` (respeita menus `<details open>` de anotações e diálogos) e
  `VersionDrawer`; marcadores de diff independentes de cor (`underline` pontilhado
  + `sr-only` em `<ins>`, `line-through` + `sr-only` em `<del>`, tokens
  semânticos de foco) em `DiffUnifiedView` e `DiffSplitView`; cabeçalho de
  versões com link direto `Voltar ao editor` e número da versão ativa
  (`VersionsHeader`, `Main`); confirmação de restauração explicando cópia de
  segurança e recuperação de conflito (`RestoreVersionButton`).
- **8.5 (Documento narrativo `/codex/editor` — concluído pelo Antigravity):**
  alinhamento à convenção Opção A com `EditorToolbar` no cabeçalho e
  `EditorSaveIndicator` no rodapé de status (`CodexEditorHeader`, `Main`),
  sobreposição estreita com `usePanelOverlay`, `Escape` em camadas em
  `CodexDocVersionPanel`, lista extraída (`CodexDocVersionList`), marcadores de
  diff independentes de cor (`CodexDocDiffView`) e modais de confirmação com
  aviso de cópia de segurança para restaurar e excluir versões
  (`CodexDocVersionActions`).
- **Verificações executadas (browser / fixtures sintéticas):**
  - `python3 scripts/ai_checks.py verify --scope governance`: aprovado (26/26 testes).
  - `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc`,
    `eslint --max-warnings=0`, 119/119 Vitest em 28 arquivos após conciliação
    com Fase 9, `check:ui` com todos os `.tsx <= 70` linhas, `vite build` e
    4/4 webdriver).
  - Playwright (`dist-e2e`, porta `32551`): **88/88 aprovados** em Chromium +
    Firefox nas 10 suítes da Fase 8 (`editorChrome`, `editorCodexReturn`,
    `caretNavigation`, `lineBreakNavigation`, `pagedCaret`, `pagedEditor`,
    `review`, `versionHistory`, `phases34Worldbuilding`, `historyNavigation`),
    incluindo consulta no modo foco com `Escape` em camadas e restauração com
    confirmação e cópia de segurança no documento narrativo.
- **Pendente:** validação desktop nativa Tauri + SQLite real + IME e WebView2
  no Windows (Fase 10).

---

# Fase 9 · Criação, configurações e preparação do livro (Opção A implementada)

Data: 25/12/2026. Branch `feature/ux-09-formularios` em worktree isolado
(`/home/rafael/dev/projetos/pessoais/my-book-writer-ux-09`) a partir de
`origin/develop` (`3006020`). Trabalhado em paralelo ao Codex (Fase 6 em
`feature/ux-06-livro`, porta `32551`), com porta de prévia dedicada `32571`.

## Objetivo e critérios de aceite

- Implementar a **Opção A — Caderno Editorial por Seções com Coluna de Resumo**
  aprovada pelo usuário nos lotes **9.1 a 9.6** (perfil/entrada offline,
  criação de livro/série/universo, configurações da obra, configurações do
  aplicativo, páginas iniciais, prévia e exportação).
- Deixar explícito em cada bloco se a alteração afeta **este dispositivo**,
  **este perfil**, **esta obra** ou **apenas esta saída**, e se aplica
  imediatamente ou ao confirmar salvamento.
- Harmonizar **Novo livro** (`/books/new`) e **Configurações do livro**
  (`/books/settings`), exibir pendências não salvas, direcionar foco ao
  primeiro campo inválido, isolar meta da obra e zona de perigo do formulário
  principal e sinalizar a dependência entre Copyright e Folha de rosto.
- Preservar integralmente menu lateral global, barra superior, detalhe do livro
  (`/books/view`), quadro de trama, editor, rotas, contratos IPC, Rust, SQLite,
  `src/components/shared/`, `src/components/ui/`, `src/styles/`, testes
  compartilhados e documentos comuns (`docs/frontend-design.md`,
  `docs/ui-quality.md`, `docs/ux/README.md`).

## Escopo afetado

- Utilitários e hooks: `src/utils/preparationScope.ts`,
  `src/utils/preparationScope.test.ts`, `src/hooks/useOfflineOnboarding.ts`,
  `src/hooks/useNewBookForm.ts`.
- Lote 9.1 (Perfil e entrada): `src/components/auth/Main.tsx`,
  `WelcomeView.tsx`, `OfflineProfileHeader.tsx`, `OfflineProfileView.tsx`.
- Lote 9.2 (Criação): `src/components/books/new/NewBookForm.tsx`,
  `BookInfoFields.tsx`, `NewBookCollections.tsx`, `LayoutSettingsFields.tsx`,
  `NewBookSummaryCard.tsx`, `CoverDropZone.tsx`; `src/components/library/CollectionForm.tsx`
  (consumido por `SeriesDialog.tsx` e `UniverseDialog.tsx`).
- Lote 9.3 (Configurações da obra): `src/components/books/settings/useBookSettings.ts`,
  `Main.tsx`, `SettingsForm.tsx`, `SettingsInfoFields.tsx`,
  `SettingsCollections.tsx`, `SettingsLayoutFields.tsx`, `SettingsSummaryCard.tsx`,
  `BookGoalField.tsx`, `SettingsDangerZone.tsx`, `DeleteBookModal.tsx`,
  `SettingsFooter.tsx`.
- Lote 9.4 (Aplicativo): `src/components/settings/SettingsTabs.tsx`,
  `BackupSettingsSection.tsx`, `BackupFeedbackBanner.tsx`,
  `ThemePreferencesCard.tsx`, `WritingGoalsSettingsCard.tsx`,
  `EditorPreferencesSection.tsx`, `SettingsScopeGuide.tsx`,
  `KeyboardShortcutsSection.tsx`.
- Lote 9.5 (Páginas iniciais): `src/components/books/frontMatter/FrontMatterForm.tsx`,
  `FrontMatterTabContent.tsx`, `CopyrightSection.tsx`, `FrontMatterSummary.tsx`.
- Lote 9.6 (Prévia e exportação): `src/components/books/preview/PreviewHeader.tsx`,
  `PreviewWorkspace.tsx`, `PreviewToc.tsx`; `src/components/books/export/Main.tsx`,
  `ExportReviewCard.tsx`.
- Testes E2E: novo `src/tests/e2e/preparationForms.spec.ts` (zero alterações em
  testes compartilhados ou snapshots de `uiVisual.spec.ts`).

## Contratos de navegação preservados

- Entradas com `bookId`: `/books/settings?bookId=...`,
  `/books/front-matter?bookId=...`, `/books/preview?bookId=...` (e opcional
  `chapterId`), `/books/export?bookId=...`.
- Retornos preservados: Configurações e Páginas iniciais retornam para
  `/books/view?bookId=...`; Prévia retorna para `/books/editor?bookId=...&chapterId=...`
  e avança para `/books/export?bookId=...`; Exportação mantém links contextuais
  para `/books/preview?bookId=...`, `/books/front-matter?bookId=...`,
  `/books/settings?bookId=...`, `/books/view?bookId=...` e
  `/books/editor?bookId=...&chapterId=...`.

## Verificações executadas (browser/fixture sintética)

- `python3 scripts/ai_checks.py verify --scope governance`: aprovado (26/26 testes).
- `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc`,
  `eslint --max-warnings=0`, 119/119 Vitest em 28 arquivos, `npm run check:ui`
  com todos os `.tsx <= 70` linhas, `vite build` e 4/4 testes webdriver).
- Playwright (`dist-e2e`, porta isolada `32571`):
  - `uiVisual.spec.ts` (Chromium): **4/4 aprovados** (sem alteração de baselines).
  - `preparationForms.spec.ts`: **10/10 aprovados** (5 Chromium + 5 Firefox).
  - `uiAppearance`, `uiStates`, `bookSettings`, `bookSections`, `libraryUniverses`,
    `bookPreview`, `exportAudit`, `pdfExport`, `uiBookNavigation`:
    **71/71 Chromium + 71/71 Firefox = 142/142 aprovados** (total **156/156**
    testes Playwright aprovados, 0 falhas, 0 pulados).
- `git diff --check`: aprovado.

## Pendências e coordenação

- Validação desktop nativa (Tauri + SQLite real + geração real de PDF/EPUB/DOCX
  em perfil descartável + restauração física de backup + leitores externos e
  Windows WebView2) permanece pendente para a Fase 10 / validação desktop.

---

# Fase 6 · Livro, capítulos e trama

25/12/2026 · `feature/ux-06-livro` · base `3006020`.
[Plano e critérios](docs/ux/06-livro.md) · [Decisão visual](docs/frontend-design.md).

O usuário escolheu **B** após comparar a composição compacta e a composição
com capa em 54 capturas locais. Referências apresentadas incluem o
[Corkboard do Scrivener](https://www.literatureandlatte.com/blog/organize-your-scrivener-project-with-the-corkboard)
e os [cartões do Plottr](https://docs.plottr.com/article/57-timeline-scene-cards).

- 6.1 e 6.2 implementadas no detalhe da obra. Mesma capa do Início, quatro
  atalhos, criação junto da vista e grade com menus independentes dos links.
  Em 800 × 600, com menu recolhido e a mesma obra sintética, quatro capítulos
  completos aparecem onde antes cabia um.
- 6.3 implementada em `useBookDetail` e `useChapters`. Teste de teclado e
  arraste com IDs c0,c1,c2 → c0,c2,c1 → c2,c1,c0, conferidos após recarga.
  Falha simulada de reordenação recupera a ordem, sem antecipar sucesso.
- 6.4 e 6.5 implementadas com quadro responsivo, identificação editorial,
  recuperação de falhas e memória de vista e foco por obra durante a sessão.
  O teste de dois volumes confere POV, local, aparição e remoção de vínculo.
  A rota aceita `bookId` e `id` legado. Ações usam `bookId` e o editor recebe
  também `chapterId`. Fase 9 em árvore separada, sem alterações nestas entradas.
- Evidência local em `docs/testes/livro-implementado/index.html` com dados
  fictícios, dois temas e janelas de 800, 1440 e 1920 px. Axe em Chromium
  a 800 × 600 sem violações nos recortes da página e diálogo de trama.
  A auditoria completa apontou `label-content-name-mismatch` no botão de
  perfil global. O caminho global exibe “Livro” com o alias legado. Ambos
  ficam registrados para a revisão da moldura, preservada neste lote.
- Governança aprovada (26 testes) e Playwright aprovado (74 testes em
  Chromium e Firefox nas sete suítes da fase, incluindo bookWorkspace).
  Verificação frontend aprovada com TypeScript, ESLint, 117 Vitest,
  check:ui, build e script de testes WebDriver. Testes de navegador usam
  armazenamento simulado. Tauri com SQLite real e Windows WebView2 ficam
  para a Fase 10.

# Fase 7 · Fichas e construção de mundo (Dossiê Editorial Opção A + Linha do Tempo)

Data: 25/12/2026. Branch `feature/ux-07-fichas` em worktree isolado
(`/home/rafael/dev/projetos/pessoais/my-book-writer-ux-07`) a partir de
`origin/develop` (`9194f53`). Trabalhado em paralelo ao Codex (Fases 5 e 6 em
`feature/ux-05-inicio`), com porta de prévia dedicada `32571`.

## Objetivo e critérios de aceite

- Implementar a **Opção A — Dossiê Editorial com Resumo e Referências Laterais**
  aprovada pelo usuário para `/codex/sheet` (personagens, lugares e conceitos)
  e o layout cronológico em 2 colunas da **Fase 7.5** em `/codex/timeline`.
- Preservar 100% do mapa de paridade funcional da Fase 7 (identidade, galeria,
  categorias até 64, campos até 256 nos 6 tipos, modelos, vínculos, aparições
  no manuscrito, modo arquivado, navegador "Ver fichas", proteção contra
  descarte de rascunhos, linha do tempo com eras livres e reordenação manual).
- Manter intactos menu lateral global, barra superior, catálogos da Fase 4
  (`/library`, `/codex`), `/codex/editor`, `src/components/shared/`,
  `src/components/ui/`, `src/styles/`, `src-tauri/` e `package*.json`.
- Em `800 × 600` (fixture sintética Ayla), nome da ficha, acesso à galeria,
  categoria ativa e primeiro valor devem ficar visíveis na viewport sem rolar,
  com variação `<= 24 px` entre 0 e 1 imagem.
- Todos os arquivos `.tsx` com no máximo 70 linhas (`npm run check:ui`), zero
  `any` explícito e conformidade WCAG 2.1 AA nos temas claro e escuro.

## Escopo afetado

- Hooks e utilitários: `src/utils/codexDossier.ts`, `src/utils/codexDossier.test.ts`,
  `src/hooks/useCodexDossier.ts`, `src/hooks/useCodexIdentity.ts`,
  `src/hooks/useEntityAppearances.ts`.
- Dossiê (`/codex/sheet`): `src/components/codex/sheet/dossier.module.css`,
  `SheetContent.tsx`, `SheetHeaderSummary.tsx`, `SheetPendingBadges.tsx`,
  `SheetNarrowShortcuts.tsx`, `SheetLocalDrawer.tsx`, `SheetGalleryPreview.tsx`,
  `SheetRelationsCard.tsx`, `EntityAppearancesCard.tsx`, `IdentityForm.tsx`,
  `Gallery.tsx`, `CategoryTabs.tsx`, `CategoryJumpMenu.tsx`, `FieldReadRow.tsx`,
  `CategoryPanel.tsx`, `StructureToolbar.tsx`, `SheetFields.tsx`.
- Linha do Tempo (`/codex/timeline`): `src/components/codex/timeline/timeline.module.css`,
  `Main.tsx`, `TimelineEventCard.tsx`.
- Testes E2E e snapshots: novos `src/tests/e2e/codexDossierLayout.spec.ts` e
  `src/tests/e2e/codexTimelineLayout.spec.ts`; atualizados
  `src/tests/e2e/codexSheet.spec.ts` (+ 4 baselines `codex-sheet-*.png`
  revisados visualmente), `src/tests/e2e/codexStructure.spec.ts`; ajustes
  mínimos de abertura do painel de identidade em `src/tests/e2e/codexCatalog.spec.ts`
  (1 linha) e `src/tests/e2e/panelWorkspaces.spec.ts` (2 linhas) — sinalizados
  para coordenação com Codex.
- Documentação: `docs/frontend-design.md`, `docs/codex-sheet.md`,
  `docs/codex-tabs.md`, `TASK.md`.

## Decisões relevantes

- **Estado hoisted único (`useCodexDossier`):** identidade, galeria, estrutura,
  aparições e catálogo vivem em uma única instância na ficha para evitar perda
  de rascunhos ao alternar painéis ou redimensionar; `Escape` em camadas
  verifica `event.defaultPrevented`, estados de modal e `:popover-open` /
  `[role="dialog"]` / `[role="menu"]` para fechar modais e popovers internos
  antes de fechar o painel local.
- **Modo consulta vs. edição:** fichas com valores salvos abrem em leitura limpa
  (`FieldReadRow` + botão `Editar campos`), enquanto fichas recém-criadas/vazias
  abrem diretamente prontas para preenchimento.
- **Índice de categorias sem alterar `ActionPopover.tsx`:** `CategoryJumpMenu`
  reaproveita `useLibraryCreateMenu` diretamente e aparece quando a ficha tem
  mais de 6 categorias, mantendo `src/components/shared/` inalterado.
- **Falha explícita em Aparições:** `useEntityAppearances` descarta respostas
  obsoletas com contador monotônico (`seqRef`) e expõe erro com botão
  `Tentar novamente` em vez de mascarar falhas como lista vazia.

## Verificações executadas (browser/fixture sintética)

- `python3 scripts/ai_checks.py verify --scope frontend`: aprovado (`tsc --noEmit`,
  `eslint`, 117 testes Vitest em 27 arquivos, `npm run check:ui` com todos os
  `.tsx <= 70` linhas, `vite build` e 4 testes webdriver).
- `python3 scripts/ai_checks.py verify --scope governance`: aprovado.
- Playwright (`MBW_STATIC_PORT=32571`, `dist-e2e`):
  - `uiVisual.spec.ts` (Chromium): **4/4 aprovados** (sem regressão em Início,
    Biblioteca, Códice e Configurações).
  - Suítes da Fase 7 (`codex`, `codexCatalog`, `codexSheet`, `codexStructure`,
    `panelWorkspaces`, `phases34Worldbuilding`, `adaptiveCatalog`,
    `codexDossierLayout`, `codexTimelineLayout`): **122/122 aprovados** em
    Chromium + Firefox (0 falhas, 0 pulados), com `axe-core` WCAG 2.1 AA limpo
    nos temas claro/escuro em 320–2560 px.
- `git diff --check`: aprovado.

## Pendências

- Validação desktop nativa (Tauri + SQLite real + WebView2 no Windows) permanece
  pendente para a Fase 10 / integração final.
- Coordenar no merge com `feature/ux-05-inicio` (Codex) os ajustes mínimos nos
  testes compartilhados `panelWorkspaces.spec.ts` (2 linhas) e
  `codexCatalog.spec.ts` (1 linha), além da consolidação em `TASK.md` e
  `docs/frontend-design.md`.

---

# Fase 5.2 a 5.4 · Início compacto implementado

25/12/2026 · `feature/ux-05-inicio` · Base `9194f53` (Fase 4 integrada).
Objetivo e aceite — opção B aprovada, retomada por ID com capa à esquerda,
metas opcionais, até três outras obras e recuperação do foco. Escopo restrito
ao Início, ordenação reaproveitada da Biblioteca, testes e documentação.
Menu e barra superior preservados. Sem alterações em dados, IPC ou Fase 7.

- A Biblioteca continua com limite de três. O Início solicita quatro, separa
  o primeiro e apresenta os restantes. Primeiro acesso, falha e carregamento
  são distintos. [Passagem para a Fase 6](docs/ux/05-inicio.md).
- Chromium local com API simulada, troca de destaque após salvar outra obra,
  navegação e retorno à ação de origem. Comparação de 36 estados implementados
  sem excesso horizontal ou vertical nas amostras de 800, 1440 e 1920 px.
  Galeria local em `docs/testes/inicio-implementado/index.html` com 108 capturas
  verificadas, incluindo as anteriores e a proposta. Quatro referências do
  Início comparadas e atualizadas. Impeccable apontou raios de borda. Mantidos
  os 4 px da barra de progresso aprovada e estilos existentes da Biblioteca.
- Frontend e governança aprovados, com 114 testes Vitest e 26 de governança.
  Playwright de páginas afetadas
  com 75 aprovações Chromium e 71 Firefox. Quatro capturas exclusivas de Chromium
  ignoradas no Firefox. Dois erros de página ausente durante build simultâneo
  desapareceram ao repetir o lote inteiro do Chromium com o build estável.
- Pendente integração autorizada. SQLite, Tauri e Windows/WebView2 não testados.

---

# Fase 5.1 · Início e retomada da obra

25/12/2026 · Codex em `feature/ux-05-inicio`, base `9194f53`. Antigravity
trabalha na Fase 7 em árvore separada. [Plano](docs/ux/05-inicio.md).
Escopo desta etapa — diagnóstico e alternativas para `/home`. Sem alterações
no produto. Manter moldura global, aviso local e links de criação e Biblioteca.

- Objetivo e aceite — identificar a obra mais recente pelo dado confirmado,
  abrir seu detalhe em uma ação e permitir primeira criação sem livro fictício.
  O destino da Fase 6 continua `/books/view?bookId=…`. Nenhum capítulo presumido.
- Estudos locais em `docs/testes/ux-fase-5/index.html` (ignorados pelo Git).
  A destaca a capa à direita. B agrupa capa e título à esquerda. Ambas avaliam
  até três outras obras sem repetir a principal e metas opcionais.
  Referências de [retomada](https://support.apple.com/en-tm/guide/books/ibks5f526382/mac)
  e [metas](https://help.ulysses.app/the-dashboard/goals).
- Chromium com dados fictícios, 6 cenários locais aprovados com menu compacto e
  3 comparações com menu expandido. Verificados seletores e 108 capturas em
  claro/escuro, 800 × 600, 1440 × 900 e 1920 × 1080. Incluem tela atual,
  duas propostas estáticas, zero, um e quatro livros. Testados na aplicação
  atual carregamento, erro e nova tentativa, criação, abertura por teclado
  e troca de destaque após edição confirmada pela API simulada.
- Em 800 × 600, quatro livros, metas e menu compacto, o limite inferior do
  link da Biblioteca passou de 814 px na tela atual para 420 px no estudo A
  e 385 px no B. Navegar de volta do detalhe deixou o foco em body na tela
  atual. Recuperar foco na retomada e testar com histórico na implementação.
- A escolha de B com recentes foi implementada nos lotes 5.2 a 5.4 acima.

---

# Planejamento compartilhado de UX · continuidade da Fase 4

Objetivo e aceite — disponibilizar um [índice para Codex e Antigravity](docs/ux/README.md)
e um plano por fase restante com fronteiras, dependências, critérios de paridade
e regressões. Somente documentação. A divisão de trabalho e as alternativas
da [Fase 7](docs/ux/07-fichas.md) são propostas, sem delegação ou escolha presumida.

- Inspeção de rotas e componentes, pesquisa em fontes primárias e medição
  do dossiê no Chromium com a fixture Aurora, uma personagem e zero/uma imagem.
  Seis cenários medidos no build local em 800, 1440 e 1920 px. Em 800 × 600
  o primeiro campo começa em 1.550 px sem imagem e 1.966 px com uma.
- Governança aprovada em 26 testes e 69 destinos locais verificados no conjunto.
  Versões portáteis em `docs/testes/plano-ux-completo.md` e `.html`. No HTML,
  conferidos no Chromium a navegação até a Fase 7, seis imagens e as larguras
  de 390, 800 e 1440 px. Os arquivos em docs/testes são locais e ignorados.
- Próximas decisões — integrar a Fase 4 quando autorizado e comparar as opções
  de ficha antes de aplicar uma nova composição. Preservar todo o trabalho local
  dos catálogos. Nenhum teste nativo ou mudança no produto nesta tarefa.

# Fase 4 · Catálogos adaptáveis

Branch `feature/catalogos-adaptaveis` a partir de `develop` em 196886e.
Objetivo e aceite — Biblioteca e Códice começam pela grade A e oferecem a
lista B no seletor, com busca preservada, criação primeiro e primeiro título
visível em 800 × 600 com menu compacto. Manter menu e barra superior globais.

- Cabeçalho local compacto, barra de resultados, criação e regras de largura
  compartilhadas. A grade recolhe filtros até 952 px úteis, a lista até 740 px.
  A preferência da Biblioteca continua salva. O Códice mantém a vista ao voltar
  do dossiê e separa os controles de filtros da ficha e do catálogo.
- Escopo limitado ao frontend, testes e documentação. Sem mudanças de dados,
  IPC ou dependências. A correção Tauri do PR #130 já integra a base.
- Verificação de frontend aprovada, incluindo 114 testes Vitest, lint, TypeScript,
  contrato de UI e build. Comparadas 16 referências Chromium em claro e escuro.
  Capturas locais com dados fictícios em `docs/testes/catalogos-implementados/`.
- Governança aprovada em 26 testes. Playwright no build final com dados
  fictícios e servidores isolados, 138 aprovados em Chromium e 134 em Firefox.
  Quatro comparações visuais exclusivas do Chromium ignoradas em Firefox.
  Galeria local conferida nas 24 combinações. Sem execução nativa nesta fase.
  Windows/WebView2 permanece pendente para a validação de release.

---

# Eliminação das versões transitivas vulneráveis de `zip` e resiliência no boot Windows

Data: 24/12/2026. Branch `fix/zip-transitive-alerts` (worktree separado a partir
de `origin/develop`, merge `196886e`). Sem issue remota dedicada; referência aos
alertas Dependabot abertos `#23`, `#24`, `#25`, `#26` e `#27` (todos para crate
`zip < 9.0.5` em `src-tauri/Cargo.lock`).

## Objetivo e critérios de aceite

- Eliminar completamente versões transitivas vulneráveis de `zip` (`6.0.0` via
  `epub-builder 0.8.3` e `8.6.0` via `docx-rs 0.4.22`), unificando o grafo em uma
  única versão segura (`zip 9.10.0`), sem suprimir alertas, sem alterar frontend
  ou catálogo de design e preservando Tauri Rust `2.13.1` / `@tauri-apps/api 2.13.0`.
- Preservar operação 100% offline, dados do usuário e fidelidade de exportação
  DOCX, EPUB 3 e PDF.
- Corrigir a falha silenciosa de inicialização no Windows (`v0.2.0-beta.1` abre a
  janela e fecha imediatamente): padronizar fim de linha LF em migrations SQL
  (`.gitattributes`), reconciliar de forma segura checksums equivalentes LF/CRLF
  no `sqlx::migrate!` sem flexibilizar adulterações reais, ocultar a janela até a
  conclusão do `setup` (`visible: false` + `window.show()`) e registrar/exibir
  erros de inicialização em `startup-error.log` + diálogo nativo.

## Decisões

- **EPUB (`epub-builder` → empacotador nativo em `epub_package.rs`):** mesmo
  `epub-builder 0.9.0` (20/12/2026) mantém `zip ^6.0.0` e falha ao compilar com
  `default-features = false` por import incondicional `use libzip::result::ZipError`
  em `src/lib.rs`. A substituição por `EpubPackage` em `epub_package.rs` usando
  diretamente `zip 9.10.0` gera EPUB 3.0 válido em passo único (`mimetype`
  descomprimido primeiro, `META-INF/container.xml`, `OEBPS/content.opf`,
  `OEBPS/nav.xhtml` com `toc`/`landmarks`, `OEBPS/toc.ncx`, CSS, front matter,
  capítulos e imagens PNG), removendo `epub-builder` e `zip 6.0.0` (além do
  reempacotamento posterior).
- **DOCX (`docx-rs`):** a última versão publicada no crates.io (`0.4.22`,
  21/07/2026) ainda depende de `zip ^8.6.0`, mas o repositório oficial
  `bokuweb/docx-rs` já migrou para `zip 9.0.5` nos PRs #944 (`ad7fede6a7`) e #952
  (`3b959fa73e6ea78a3c96ab50416407b2c3b8fa7a`). Aplicado `[patch.crates-io]`
  fixado nesse commit imutável do upstream oficial, removendo `zip 8.6.0` e
  permitindo remoção em 2 linhas assim que `docx-rs >= 0.4.23` for publicado no
  crates.io.
- **Boot Windows & migrations:** `.gitattributes` força `*.sql text eol=lf` e
  `*.sh text eol=lf`. `reconcile_eol_migration_checksums` (usada no boot e no
  staging de restauração de backup) só atualiza `_sqlx_migrations.checksum` quando
  o SHA-384 gravado coincide exatamente com a variante LF ou CRLF do SQL embutido.
  A janela principal inicia com `"visible": false` em `tauri.conf.json` e é
  exibida em `lib.rs` após `app.manage(AppState)`; falhas gravam
  `startup-error.log` e exibem `MessageDialogKind::Error` antes de encerrar.

## Escopo afetado

- `.gitattributes`
- `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `src-tauri/tauri.conf.json`
- `src-tauri/src/lib.rs`, `src-tauri/src/database/connection.rs`
- `src-tauri/src/services/backup_service/staging.rs`
- `src-tauri/src/services/export/epub.rs`, `epub_media.rs`, `epub_package.rs`
- `TASK.md`

## Evidências executadas

- `python3 scripts/ai_checks.py verify --scope governance`: aprovado (metadados,
  links locais, versão `0.2.0-beta.1` alinhada e 26 testes Python aprovados,
  incluindo compatibilidade `@tauri-apps/api 2.13.0` ↔ `tauri 2.13.1`).
- `python3 scripts/ai_checks.py verify --scope native`: aprovado (`cargo fmt --check`,
  `cargo check --locked` e `cargo test --locked --lib` com **87 aprovados, 0 falhas,
  4 ignorados** que requerem Chromium local preparado).
- `cargo test --locked --lib services::export -- --nocapture`: **32 aprovados,
  0 falhas, 4 ignorados**, incluindo o novo teste estrutural de EPUB 3.0 e todos os
  testes de fidelidade DOCX/EPUB/front matter/mídia.
- `cargo tree -i zip`: apenas `zip v9.10.0` permanece no grafo.
- `git diff --check`: aprovado.

## Pendências e confirmação pós-merge

- Confirmação do fechamento automático dos alertas Dependabot `#23`–`#27` ocorre
  no GitHub somente após o merge na branch monitorada (`develop` / `main`).
- Remover `[patch.crates-io]` de `src-tauri/Cargo.toml` e atualizar para
  `docx-rs = "0.4.23"` quando a versão for publicada no crates.io.
- Validar visualmente o instalador Windows NSIS (`v0.2.0-beta.2`) com WebView2
  real após o merge.

---

# Compatibilidade do Tauri 2.13

Após o PR #124, a CLI bloqueou o build desktop com a API JavaScript 2.13.0
e o crate tauri 2.12.5. Objetivo e aceite — manter a API, alinhar o Rust
à mesma série e verificar o executável. Branch `fix/align-tauri-2-13`.

- Cargo.toml fixa a série ~2.13.1. Cargo.lock resolve o plugin de diálogo
  2.9.0 para compatibilidade com GTK 0.19. Sem mudança de IPC ou dados.
- O teste de governança compara as versões resolvidas nos lockfiles.
  Falhou com a combinação anterior e passou com a correção.
- Verificações locais por escopo com scripts/ai_checks.py aprovadas.
  Governança 26, Vitest 114, Rust 84 aprovados e 4 ignorados.
  `npm run tauri -- build --debug --no-bundle` gerou o executável Linux
  com Chromium preparado. Instalador e Windows/WebView2 não testados.

---

# Fase 3 — Sistema de design editorial

Base em develop após o [PR 128](https://github.com/rafaelpacinii/my-book-writer/pull/128)
da Fase 2, merge 3676718. Branch local `feature/mbw-design-system`.

Objetivo — consolidar escalas, densidade, famílias de páginas e interações em
um [catálogo executável](docs/design-system/README.md), sem alterar páginas,
moldura global ou dependências do produto.

- Catálogo em docs/design-system com componentes e estilos do aplicativo.
  Cópia offline e capturas locais em docs/testes. Dados fictícios em memória.
- Aceite da primeira versão — temas, cores lidas do CSS, exemplos editáveis,
  validação, diálogo com Escape e retorno de foco, carregamento, vazio,
  busca sem resultados e recuperação de erro.
- Verificações — geração com build.mjs, TypeScript do catálogo e check.mjs
  em Chromium offline nos dois temas e três dimensões. Revisão visual por
  amostragem em 800 e 1440 px. Sem validação no WebView2.
- Próximo passo — revisar o ritmo proposto e escolher a composição dos pilotos
  antes de aplicar mudanças nas rotas da Biblioteca e do Códice.

---

# Fase 2 — Ferramentas e identidade editorial

24/12/2026 · Concluída localmente sobre a beta 0.2.0-beta.1 (e828d13).
Objetivo e aceite — preparar o Codex CLI para comparar páginas com a mesma
identidade. Preservar a interface, o menu global, a barra de título e as dependências
do aplicativo. Manter o registro anterior abaixo.

- [Produto](PRODUCT.md) e [identidade](DESIGN.md) reconhecidos pelo comando
  `impeccable context`. A plataforma web indica o renderizador do desktop Tauri.
- [mbw-design](.agents/skills/mbw-design/SKILL.md) integrada a mbw-frontend, ao mapa
  de documentação e ao verificador de governança. Validação da skill com
  `quick_validate.py` aprovada. Decisões por rota em [frontend-design](docs/frontend-design.md).
- Instalações pessoais em ~/.local e ~/.codex/skills, sem hooks automáticos.
  Impeccable 4.13.20 e Playwright CLI 0.1.27. Prévia Vite temporária testada com
  Chromium em 800 × 600, Biblioteca e Códice, inclusive em diretório limpo.
- `python3 scripts/ai_checks.py verify --scope all` aprovado. Governança 25,
  Vitest 114, teste do utilitário WebDriver 1, Rust 84 aprovados e 4 ignorados.
  Build com aviso de tamanho de chunk. Sem execução do WebView2 ou teste com leitores.
- Próxima etapa proposta — consolidar o sistema de design antes dos pilotos.
  Nenhum achado visual da Fase 1 foi tratado como correção já implementada.

---

# Registro anterior — Fases 3 e 4 do Roadmap (Dias 8 a 12)

Data: 24/12/2026. Estado: implementação concluída e verificada localmente.
Branch daquela entrega: `feature/phases-3-and-4-codex-worldbuilding` (após merge dos PRs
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
