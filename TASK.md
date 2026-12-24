# Tarefa atual — dívidas técnicas P1: backup e segurança desktop

Data: 04/12/2026. Estado: implementação concluída e verificada localmente. Branch sugerida: `fix/p1-backup-and-desktop-security`
a partir de `develop`. Sem issue remota conhecida.

A tarefa anterior (governança de IA e CI por escopo, 08/11/2026) foi concluída e
integrada em `develop` (PRs #103/#104); seu registro fica no histórico do Git.

## Objetivo

Eliminar as duas dívidas **P1** do [ROADMAP](docs/ROADMAP.md):
1. Backup completo (SQLite + imagens), sem erros ignorados, com restauração transacional.
2. Segurança do runtime desktop: CSP restritiva (`csp`/`devCsp`), remoção de plugins e
   permissões não utilizadas (`sql:default`, `opener:default`), e proteção contra
   path traversal e vazamento de erros em `ImageAssetService`.

## Decisões

- Autorizada pelo usuário ("corrigir as dívidas técnicas"); P1 já confirmada no ROADMAP.
- Novo formato `.mbwbackup` (ZIP): `manifest.json`, `database.sqlite` e
  `assets/<storage_key>`. Restauração continua aceitando `.sqlite`/`.db` legado.
- Exportação usa `VACUUM INTO` (snapshot consistente sem depender de checkpoint).
- Restauração não sobrescreve o arquivo do banco em uso: a cópia preparada é
  validada e migrada isoladamente, e os dados são substituídos numa única
  transação (`ATTACH` + triggers recriados + `foreign_key_check`). Falha = rollback.
- Arquivo que não é banco do My Book Writer (sem `_sqlx_migrations`) é rejeitado;
  backup de versão mais nova também.
- Backup de emergência completo antes de restaurar; falha nele aborta a operação.
- `custom_path` removido do IPC: caminhos vêm só do diálogo nativo (reduz superfície).

## Critérios

- [x] Nenhum `let _ =`/`unwrap_or(0)` mascarando falha em backup/estatísticas.
- [x] SQL de backup em repositório; comando fino.
- [x] Exportação inclui imagens com SHA-256 e escrita atômica (`.partial` + rename).
- [x] Restauração transacional com pool aberto; original intacto em qualquer falha.
- [x] Rejeita arquivo inválido, não-MBW, versão futura, ZIP com caminho inseguro
      e imagem com hash divergente antes de alterar dados.
- [x] Upgrade de backup antigo (migrations aplicadas na cópia preparada).
- [x] Operações de backup concorrentes recusadas com erro claro.
- [x] Frontend/tipos/mensagens atualizados; BR-012 e SYSTEM_STATE atualizados.
- [x] `tauri.conf.json` com `csp` (produção sem `unsafe-inline`/`unsafe-eval` em `script-src`) e `devCsp`.
- [x] `sql:default` e `opener:default` removidos de `capabilities/default.json`, `Cargo.toml` e `lib.rs`.
- [x] `ImageAssetService` bloqueia traversal fora de `images/`, valida `book_id`/extensões e limpa arquivo órfão em falha de DB.
- [x] Checks `all` reexecutados após alterações de segurança.

## Escopo

native (`services/backup_service/`, `repositories/backup_repository.rs`,
`domain/backup.rs`, `commands/backup_commands.rs`, `error.rs`,
`services/image_asset_service.rs`, `commands/image_asset_commands.rs`,
`lib.rs`, `Cargo.toml`, `Cargo.lock`, `tauri.conf.json`, `capabilities/default.json`),
frontend (`lib/api/database.ts`, `types/settings.ts`, `hooks/useSettingsPage.ts`,
`tests/e2e/uiMock.ts`), docs (`BUSINESS_RULES.md`, `SYSTEM_STATE.md`, `ROADMAP.md`).

## Evidências

- `python3 scripts/ai_checks.py verify --scope all`: aprovado integralmente.
  - Governance: metadados, links locais, versão `0.1.0` alinhada e **25 testes Python aprovados**.
  - Frontend: `next typegen`, `tsc --noEmit`, `eslint --max-warnings=0`, **112 testes Vitest (25 arquivos)**, `check:ui` e **4 testes Node do driver** aprovados.
  - Native: `cargo fmt --check`, `cargo check --locked` e `cargo test --locked --lib` aprovados (**81 passaram, 0 falharam, 4 ignorados** — incluindo os 15 testes de backup/restauração e os 4 testes de segurança desktop/path traversal).
- `git diff --check`: aprovado.

## Limites e próximos passos

- Os 4 testes ignorados de PDF real com Chromium, os diálogos nativos e a validação da CSP em runtime WebView2/instalador Windows ainda precisam ser homologados no desktop.
- Próximas dívidas do [ROADMAP](docs/ROADMAP.md) (P2): homologação do instalador Windows e uniformização dos contratos IPC/erros legados.
