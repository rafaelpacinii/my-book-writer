# Coordenação · Como duas sessões trabalham juntas

[Índice e divisão de trabalho](README.md) · [Contratos compartilhados](contratos.md)

## Antes de escrever código

- Ler [AGENTS.md](../../../AGENTS.md), [TASK.md](../../../TASK.md), [estado do sistema](../../SYSTEM_STATE.md), [mapa](../../README.md), [workflow](../../development/workflow.md) e [governança](../../ai-governance.md). Ler também [frontend](../../../src/AGENTS.md) e [nativo](../../../src-tauri/AGENTS.md) conforme o lote.
- Ativar `mbw-feature` para entregas de produto, `mbw-design` e Impeccable para planejamento visual, `mbw-frontend` para React, `mbw-native` e `mbw-migration` para Rust e dados, `mbw-export` para saídas e `mbw-pr` para preparar entregas. As skills locais ficam em [skills do projeto](../../../.agents/skills/).
- Verificar `pwd`, `git status --short --branch`, `git worktree list`, `git log -1 --oneline` e `git rev-parse origin/develop`. Conferir PRs e issues quando disponíveis. Não usar a árvore ou o servidor do outro agente. Preservar alterações locais.
- Se o manual ainda estiver somente no diretório principal, lê-lo **por caminho absoluto na árvore principal**. Um worktree novo não herda arquivos sem commit. A publicação da documentação deve ocorrer separadamente das implementações. Nunca incluir por acidente os arquivos locais do coordenador.
- Com autorização para operações locais, atualizar a referência de `develop` e criar worktrees irmãos a partir do mesmo SHA. Se a branch já existir, consultar a reserva e retomar apenas a árvore correta. Nunca recriar, limpar, fazer reset ou excluir a árvore alheia.

| Parâmetro | Codex | Antigravity |
|---|---|---|
| Primeiro trabalho | 12.1 e contratos de integração | 11.1 e cobertura de interface |
| Primeira branch | `feature/ux-12-drag-drop` | `feature/ux-11-motion` |
| Pasta irmã inicial | `my-book-writer-ux-12` | `my-book-writer-ux-11` |
| Porta da prévia | 32551 | 32571 |
| Responsável após integração | Consolidar contratos, sequência e QA de dados | Consolidar evidências visuais, teclado e acessibilidade |

Nas rodadas seguintes use a branch indicada em cada ficha e uma pasta irmã com o número da fase. Para 22, usar sufixos `-dados` e `-visual`. Em todas as rodadas, a base é a integração mais recente com as dependências necessárias. O nome da pasta não substitui a verificação de branch.

Na rodada 6, o Antigravity usa `feature/editor-20-21-integration` em `my-book-writer-ux-20-21` na porta 32571. Concentrar alterações nos adaptadores dos painéis e testes do editor. O Codex mantém o quadro de tramas e a navegação pelo livro. Enquanto C08 estiver em construção, o Antigravity pode testar C06 e C07 e revisar as fases já integradas.

### Exemplo de abertura da primeira rodada

Executar na raiz principal apenas após verificar referências, permissões e ausência da pasta e da branch pretendidas. O coordenador registra o SHA completo. O segundo agente confere a igualdade **antes** de criar sua árvore. Se a referência avançar entre as aberturas, usar o SHA já registrado para as duas. Cada sessão executa somente sua linha de criação.

```bash
git status --short --branch
git worktree list
git rev-parse --verify origin/develop

# Somente Codex
git worktree add -b feature/ux-12-drag-drop ../my-book-writer-ux-12 origin/develop

# Somente Antigravity
git worktree add -b feature/ux-11-motion ../my-book-writer-ux-11 origin/develop
```

Entrar na pasta criada e verificar `git rev-parse HEAD` e `git status --short --branch`. Preparar dependências conforme o projeto em cada árvore. Evitar compartilhar diretórios de build ou perfis de teste.

## Registro que o outro agente consegue ler

Os agentes não compartilham a conversa. O canal local proposto é o diretório irmão `my-book-writer-coordenacao/`, fora dos repositórios. Antes de começar, cada agente cria somente seu próprio arquivo, `codex.md` ou `antigravity.md`, se tiver acesso à pasta. Para ambientes separados ou sem permissão, devolver o mesmo bloco ao usuário para passagem entre sessões. Não publicar mensagens automaticamente.

Atualizar na abertura do lote, antes de ampliar escopo, ao disponibilizar um contrato e na entrega. Conferir ambos os blocos antes de editar arquivos compartilhados. As reservas iniciais deste manual já permitem trabalho em áreas exclusivas mesmo sem resposta da outra sessão.

```text
Agente / fase / lote / data
Estado = planejado | reservado | em execução | pronto para consumo | em revisão | integrado | bloqueado
Branch / worktree / porta / SHA de base / SHA disponibilizado
Arquivos exclusivos e testes reservados
Arquivos comuns solicitados e responsável pela aplicação
Contrato recebido / versão / contrato oferecido / fixture
Decisão visual e evidência Impeccable
Comandos executados / resultados / evidências / falhas / não executados
Decisão ou dependência pendente / próxima ação / responsável
```

**Pronto para consumo** exige um artefato acessível e identificado, como commit, branch publicada ou especificação copiada na passagem. Código não salvo na árvore de outro agente nunca é dependência. Um consumidor pode desenvolver contra uma fixture tipada enquanto espera. O aceite integrado exige o provedor real.

### Exemplo de passagem entre 11 e 12

O exemplo a seguir é uma **proposta inicial** para evitar espera circular. A dupla pode ajustá-la depois de verificar as convenções dos componentes. Registrar a versão efetiva no primeiro lote.

| Provedor | Consumo imediato | Teste combinado |
|---|---|---|
| 11 entrega C01 v1 | `data-motion="card"` na superfície interna e `data-motion="handle"` na alça. Fazer a mesma marcação no conteúdo renderizado em portal | Em repouso, hover e teclado realçam o alvo sem deslocar sua caixa |
| 12 entrega C02 v1 | `data-drag-active="true"` na coleção e `data-dragging="true"` no item externo. O adaptador de arraste remove os estados em qualquer saída | Ao atravessar o vizinho, somente a projeção move as caixas. Escape restaura a ordem e o foco sem escrita. Hover volta a funcionar |

Para cada C01–C11, o provedor publica campos e tipos, entradas válidas, sucesso, erro e fixture mínima. O consumidor registra a versão adotada e o teste que a cobre. Em quebra de compatibilidade, manter a versão anterior até migrar consumidores ou fazer uma entrega conjunta. O índice de contratos expressa responsabilidades de produto. As assinaturas finais pertencem ao código tipado.

## Passagem 13B → 20

Antigravity coordena a navegação global, o Códice à esquerda, a transferência de Capítulos para a direita e a adaptação dos comandos de Revisão e Histórico em 13B. Registrar previamente os arquivos compartilhados e alinhar C03 v3 com Codex. Antes de 14, entregar o estado de cada lateral, os comandos de abertura, a preservação de seleção e o teste de retorno. Em 20 consolidar as abas e integrações sobre essa base. Conferir reservas antes de tocar nos adaptadores de arraste e na barra do editor. Registrar diferenças entre a proposta e o resultado aprovado.

## Donos de recursos compartilhados

| Recurso | Responsável por escrever | Regra de transferência |
|---|---|---|
| Índice do ciclo, decisões transversais, rotas, registros de comandos Tauri, configuração de CI e dependências | Codex | O consumidor entrega nome, assinatura, importação e teste. Codex integra o registro antes do consumidor ou na mesma entrega coordenada |
| Tokens, primitivas e estilos compartilhados, documentação de decisões visuais | Antigravity | Codex envia a mudança mínima necessária. Antigravity preserva decisões anteriores e registra a rota e a escolha |
| Arquivos de domínio, clientes IPC, serviços e testes exclusivos | Dono da fase | Os limites de cada ficha valem para ambos. Em arquivo comum dividir por módulos novos ou serializar a integração |
| Migrações e tabelas compartilhadas | Codex coordena a sequência. Dono da fase escreve seu SQL reservado | Reservar nome, prefixo numérico ainda livre e objetos. Integrar em ordem crescente. Nunca renumerar migração já publicada ou aplicada em base compartilhada |
| Pacote de backup e restauração | Codex | 19 e 15 fornecem inventário de ativos, chaves, validação e cenários. Codex incorpora antes de habilitar persistência nova |
| `TASK.md`, contratos de negócio e estado geral | Cada agente registra seu bloco na própria árvore. Codex reconcilia o conjunto | Identificar fase, agente e base. Preservar blocos ativos e reconciliar explicitamente após cada merge |
| Snapshots e jornadas de outra fase | Autor da superfície ou responsável designado na reserva | Nomear novos testes por domínio. Proibir atualização global de imagens para silenciar divergências |

**Risco concreto na rodada 1.** Codex possui os arquivos que recebem sensores e eventos de arraste, incluindo cartões, grades, listas e alças. Antigravity aplica o hover nesses alvos por estilos compartilhados ou módulos CSS exclusivos e entrega a lista de atributos necessários. Codex insere os atributos em TSX quando o arquivo estiver reservado por ele. O motor movimenta o contêiner externo. O hover afeta uma superfície interna. Durante o arraste, suspender a elevação do item e dos destinos. Integrar e repetir os dois testes juntos.

**Risco concreto nas rodadas 2–5.** As alterações de tipos do Códice, galeria, mapas e capas convergem em registros nativos e backup. Reservar antecipadamente a ordem de migração e fornecer a interface de cada serviço antes de programar consumidores. Se a fase paralela atrasar, não saltar uma migração reservada em base compartilhada. Continuar testes isolados ou renegociar a reserva antes da aplicação.

## Impeccable em todo trabalho visual

Este é um requisito permanente para os dois agentes, inclusive correções pequenas. A skill orienta as decisões. O aplicativo compilado permanece independente dela.

1. **Contexto.** Localizar a skill instalada no cliente. Nesta máquina, a referência é `~/.codex/skills/impeccable/SKILL.md`. O Antigravity pode ler a mesma instalação se acessível. Seguir o procedimento de contexto da versão instalada uma vez por sessão, com a raiz do worktree como diretório atual. Ler [produto](../../../PRODUCT.md), [design](../../../DESIGN.md), [contratos visuais](../../frontend-design.md) e [qualidade](../../ui-quality.md). Se a skill estiver ausente, informar a lacuna e prosseguir nas tarefas independentes de dados, inventário e testes. Não declarar uma revisão que não ocorreu.
2. **Planejar com `shape`.** Registrar tarefa do escritor, modo, conteúdo realista, percurso, primeira ação, sucesso observável, extremos e limites. Usar `Operate` para ferramentas, `Read` para consulta e leitura, e deixar a imagem conduzir a experiência de ampliação. Respeitar decisões já registradas.
3. **Comparar.** Inspecionar tela atual e duas vizinhas. Para superfície nova ou direção diferente apresentar na conversa 2–3 links verificados de interfaces concretas, benefícios e recomendação, depois duas composições com os mesmos dados em claro e escuro, a 800 × 600 e 1440 × 900. Aguardar escolha explícita antes de aplicar a direção dependente. Registrar decisão, rota e capturas. Para continuidade de padrão aprovado, aplicar diretamente e mostrar o antes/depois.
4. **Executar.** Antes de editar UI ler `reference/craft-floor.md`. Selecionar os guias indicados na fase, respeitar os recursos reais de cada versão e não tratar nomes de comandos da skill como scripts arbitrários de terminal. Conservar EB Garamond para hierarquia editorial, Inter para controles, cores semânticas e temas do projeto. Preservar menu de 48/216 px e header de 48 px. A Fase 11 pode alterar seu feedback visual, sem reposicionar elementos.
5. **Criticar e comprovar.** Usar `critique`, `audit` e `polish` sobre o resultado renderizado. Registrar problema, impacto, mudança, evidência e risco restante. Medir foco, corte de títulos, primeiro conteúdo útil, estabilidade de geometria, contraste, uso por teclado e movimento reduzido. Rever as capturas antes de substituir qualquer baseline.

## Comandos e evidências por lote

Executar dentro da árvore correta. Usar o gerenciador e lockfiles do projeto. Para a prévia, cada agente usa **somente uma** das portas indicadas. Em um terminal, definir a porta e servir o build. Se já houver outro processo na porta, combinar outra e atualizar a reserva.

```bash
# Codex
MBW_STATIC_DIR=dist-e2e MBW_STATIC_PORT=32551 node src/tests/run-static.mjs
```

```bash
# Antigravity
MBW_STATIC_DIR=dist-e2e MBW_STATIC_PORT=32571 node src/tests/run-static.mjs
```

Em outro terminal, escolher **uma** URL e executar os filtros da fase. Recompilar a prévia após mudanças. Parar somente o próprio processo.

```bash
# Codex
export MBW_EDITOR_TEST_URL=http://127.0.0.1:32551
# Antigravity usa em seu próprio terminal, em vez da linha acima
# export MBW_EDITOR_TEST_URL=http://127.0.0.1:32571
npx playwright test phase10Journeys --project chromium --project firefox
```

| Alteração | Verificação mínima |
|---|---|
| Documentos e governança | `python3 scripts/ai_checks.py verify --scope governance` |
| Frontend | `python3 scripts/ai_checks.py verify --scope frontend` e Playwright da fase |
| Rust e SQLite | `python3 scripts/ai_checks.py verify --scope native` e testes específicos da operação |
| Contrato compartilhado, migração ou integração | `python3 scripts/ai_checks.py verify --scope all`, Playwright aplicável e evidência desktop para o que exige persistência |

Cada ficha cita filtros de testes existentes. Os nomes marcados como **novos** são entregas a criar. A ausência de uma suíte hoje não é prova de cobertura. Usar somente dados sintéticos. Evitar ler manuscritos, backups reais ou diretórios gerados em massa. Em desktop usar perfil temporário separado do ambiente do autor.

## Integração e impedimentos

- Uma entrega altera apenas o lote reservado. Verificar `git diff --check`, arquivos novos, removidos e não rastreados. Respeitar 70 linhas por TSX, rotas de composição, TypeScript estrito, IPC tipado e ausência de acesso a SQLite ou disco por React.
- Informar a outra sessão quando um contrato mudar. Se houver colisão, interromper apenas a edição do arquivo comum. O dono integra, o consumidor valida. Não resolver com substituição integral de um lado.
- Registrar evidência no bloco de passagem e em `TASK.md`. Dados sintéticos podem gerar galerias locais em `docs/testes/`. Essa pasta é ignorada pelo Git, portanto incluir no PR um resumo reproduzível e identificar a origem das capturas.
- Preparar comandos Git concretos por lote com staging explícito, Conventional Commit e PR para `develop`. Commit, push, PR, merge, publicação e mudanças remotas dependem da autorização aplicável ao ciclo. Não herdar permissões pontuais de fases anteriores.
- Após integração, verificar o SHA efetivo, sincronizar apenas árvores limpas, testar o caminho de quem consome a mudança e atualizar a passagem. Se o CI falhar, registrar causa e correção. Bloqueio nativo não transforma testes de navegador em prova de desktop.
