# Estado do sistema

Inspeção de código: **27/12/2026**. Versão declarada nos manifests: **0.2.0-beta.1**;
evidência desta tarefa fica em [TASK.md](../TASK.md); resultados históricos não substituem validação atual.

## Mapa para contribuição

| Capacidade | Implementação / entrada | Estado observado |
| --- | --- | --- |
| Biblioteca, universos e séries | `src/components/library/`, `src/hooks/`, serviços e repositórios de livros/séries/universos | Implementado; testes de domínio e navegador existentes |
| Editor, histórico e revisão | `src/components/books/`, `chapter_*`, `review_*` em Rust | Implementado; revisão esperada e restauração transacional |
| Códice e galeria | `src/lib/api/codex*`, `src/components/codex/panel/`, `src/components/shared/SidebarCodexButton.tsx`, `src-tauri/src/services/codex/` | Fase 13.1 implementada (C03 v3 + C10): acesso permanente na barra lateral (`Início` → `Biblioteca` → `Códice`), painel contextual acoplável/sobreposto, abrangência hierárquica, retomada compartilhada na Biblioteca/Início e ambiente expandido em 4 seções (`Visão geral`, `Enciclopédia`, `Linha do tempo`, `Personalização`). Validação browser/Vitest/Rust-SQLite concluída; homologação desktop nativa pendente |
| PDF/EPUB/DOCX | `src-tauri/src/services/export/` | Implementado; validação visual em leitores externos tem limites |
| Banco e migrations | `src-tauri/src/database/`, `src-tauri/migrations/` | SQLite WAL, foreign keys, SQLx migrate na inicialização |
| Backup e restauração | `src-tauri/src/services/backup_service/`, `src-tauri/src/repositories/backup_repository.rs` | Pacote `.mbwbackup` (SQLite + imagens SHA-256), restauração transacional, backup de emergência e compatibilidade `.sqlite` legado |
| Prévia web | `src/lib/api/browser*`, mocks e localStorage | Facilita UI/testes; não valida SQLite, diálogos ou WebView2 |
| Sync/API remota/MySQL | Direção no documento de arquitetura | Não identificado como fluxo operacional; não exigir rede |
| Dossiê narrativo, trama, Quick Peek, metas e linha do tempo | `src/components/codex/editor/`, `src/components/codex/timeline/`, `src/components/books/detail/ChapterPlotBoard.tsx`, `src/components/books/editor/EditorQuickPeekPanel.tsx`, `src-tauri/src/services/worldbuilding_service.rs` | Implementado (Fases 3 e 4 — Dias 8 a 12 concluídos com SQLite + Rust + Vitest + Playwright) |
| Governança e CI por escopo | `.agents/`, `scripts/`, `.github/workflows/verify.yml` | Configuração local; execução remota exige envio ao GitHub |
| Entrega Windows | `.github/workflows/windows-artifact.yml` | Workflow manual de candidato; sem publicação automática |

## Dependências entre camadas

```mermaid
flowchart LR
    UI[React e hooks] --> API[Clientes IPC TypeScript]
    API --> CMD[Comandos Tauri]
    CMD --> SVC[Serviços Rust]
    SVC --> REPO[Repositórios SQLx]
    REPO --> DB[(SQLite WAL)]
    SVC --> FILES[Ativos e exportação locais]
```

`src-tauri/src/lib.rs` registra comandos; `src/types/` e `src/lib/api/` definem
contratos frontend. Fontes em `public/fonts/`, CSS em
`src/lib/editor/bookTypography.css` e presets em
`src-tauri/resources/codex-presets.json` são compartilhados. CI considera isso,
mesmo quando a alteração aparece em apenas uma pasta.

## Dívidas observadas

- **Validação desktop da CSP:** `src-tauri/tauri.conf.json` define `csp`
  (`script-src 'self'`) e `devCsp` restritivas, `capabilities/default.json`
  removeu `sql:default` e `opener:default`, e o frontend migrado para Vite +
  `/preference-bootstrap.js` externo não gera mais `<script>` inline.
  Falta homologar no runtime WebView2/instalador Windows com editor, galeria e
  exportação reais.
- **Fronteiras e erros:** o mapeamento de erros IPC ainda não é uniforme em
  todos os módulos legados. Não replicar exceções em funcionalidades novas.
- **Desempenho:** expressões como “sub-millisecond” no material de apresentação
  são metas, sem benchmark reproduzível inventariado.
- **Distribuição:** assinatura de código, atualização automática, homologação
  de instalador e suporte macOS/Linux não são demonstrados pelo CI browser.
- **Documentação antiga:** cronogramas por “Dia N” são especificações históricas;
  consultar este inventário e o código para estado atual.

Prioridades propostas em [ROADMAP](ROADMAP.md). Não foram criadas issues remotas,
regras de proteção ou releases por esta alteração.
