# Plano de implementação da interface editorial

**Ciclo atual** · Consulte o [manual das fases 11–22](ciclo-2/README.md) para começar com Codex e Antigravity. Este documento preserva o planejamento das fases 4–10.

**Histórico do primeiro ciclo.** Esta é a trilha de UX das páginas internas. O [roadmap funcional](../roadmap-funcionalidades.md) tem outra numeração. Documento de planejamento de 24/12/2026, baseado em `196886e` com as alterações locais da Fase 4. Consultar [TASK.md](../../TASK.md), a árvore atual e os PRs antes de assumir o estado de uma fase.

O resultado desejado é que uma pessoa encontre uma obra, escreva, consulte o mundo e retorne ao mesmo trecho sem reaprender a interface. Todas as funções atuais devem continuar disponíveis. A divisão de trabalho abaixo é proposta. Nenhum agente está mobilizado por este documento.

## Mapa e sequência

Fases 1 a 3 cobriram diagnóstico, ferramentas e [sistema de design](../design-system/README.md). A escolha da grade A e lista B vale para os catálogos. A composição interna da ficha ainda precisa ser escolhida.

| Fase e plano executável | Entrega | Responsável proposto | Dependência |
| --- | --- | --- | --- |
| 4 · Fechar catálogos | Conferir galeria, revisar diff e integrar com autorização | Codex | Trabalho local em `feature/catalogos-adaptaveis` |
| [5 · Início](05-inicio.md) | Retomar a obra correta e iniciar a primeira | Codex | Referência visual da 4 |
| [6 · Livro](06-livro.md) | Capítulos, quadro de trama e comandos da obra | Codex | Destino e retorno combinados com 5 |
| [7 · Fichas e mundo](07-fichas.md) | Dossiê, estrutura, vínculos, galeria e cronologia | Antigravity | Base da 4 e escolha da proposta interna |
| [8 · Escrita](08-escrita.md) | Editores, consulta rápida, revisão e versões | Codex | Contratos de origem, foco e retorno de 6 e 7 |
| [9 · Preparação](09-preparacao.md) | Criação, preferências, páginas iniciais e exportação | Antigravity | Encerrar 7 ou designar outro responsável. Alinhar saídas de 6 |
| [10 · Validação](10-validacao.md) | Jornadas integradas, acessibilidade e desktop | Codex coordena, Antigravity reproduz | Resultados das demais fases |

**Primeira dupla sugerida** — Codex prepara 5 enquanto Antigravity compara as opções de 7 com a interface atual. Continuar 6 em paralelo a 7. Depois, 8 e 9 podem avançar juntos. Os números indicam escopo, não uma fila obrigatória. Antes de integrar 4, ambos podem investigar e preparar alternativas. Uma árvore baseada apenas em `develop` pode ainda não conter os catálogos locais.

### Fechamento da Fase 4

1. Confirmar pelo diff e pelo histórico se já chegou a `develop`. Se pendente, revisar as 16 referências e a galeria local em `docs/testes/catalogos-implementados/` se disponível. Capturas ignoradas pelo Git não acompanham outros worktrees.
2. Repetir `npx playwright test adaptiveCatalog libraryCreationPanel codexCatalog panelWorkspaces uiVisual`. Em 800 × 600 com menu compacto, identificar o primeiro título, buscar, trocar grade/lista pelo teclado, abrir e voltar. Preservar preferência da Biblioteca e estado de sessão do Códice.
3. Separar a entrega dos catálogos deste plano. O roteiro local de entrega da Fase 4 cita `TASK.md`. Revisar seus trechos antes de preparar commits separados. Conferir CI e, quando autorizado, integrar em `develop`. Comunicar o SHA integrado aos dois agentes. Validação Windows continua na Fase 10.

## Acordo de trabalho paralelo

1. **Antes da edição**, verificar `git status -sb`, `git worktree list`, `git log -1 --oneline` e `git diff --name-only develop...HEAD`. Conferir também arquivos não rastreados e o que o outro agente reservou. Registrar a distribuição em uma mensagem compartilhada pelo responsável pelo projeto ou em uma issue existente quando autorizado. Um arquivo local ignorado ou uma alteração sem commit em outra árvore não é um canal compartilhado.
2. **Isolar** cada entrega em um worktree próprio e uma branch `feature/*` da mesma revisão de `develop`. Se a base não contiver o plano, indicar o caminho deste diretório para leitura ou enviar a cópia ao outro agente. Não reutilizar uma árvore de correções ou dependências. Cada árvore usa dependências e saídas próprias, com dados sintéticos. Proibido limpar mudanças alheias.
3. **Um escritor por arquivo**. Reservar componentes, hooks, CSS, testes e referências pelo caminho completo antes de começar. A pasta indicada em cada plano delimita o domínio. Não é reserva automática dos arquivos externos que ela importa. Se os dois precisarem mudar o mesmo arquivo, o coordenador prepara primeiro um PR pequeno de contrato ou recebe os dois pedidos e aplica uma alteração única. A outra frente continua com trabalho independente.
4. **Coordenação central**. Codex mantém o índice, a consolidação em `TASK.md`, `docs/frontend-design.md`, `docs/ui-quality.md`, este plano e os testes transversais. Cada agente registra objetivo, aceite e checagens na sua cópia de `TASK.md` em bloco identificado pela fase. Integrar esses blocos em sequência, preservando os demais. Ao trabalhar sobre a mesma cópia, somente o coordenador edita o arquivo e incorpora a ficha de entrega do parceiro.
5. **Arquivos sensíveis**. Combinar previamente mudanças em `src/components/shared/`, `ui/`, `src/styles/`, rotas, tipos, clientes IPC, fontes, configurações, lockfiles e fixtures comuns. Menu global e barra superior ficam preservados. Evitar redesenho indireto por seletores globais. Mudança nativa, de dados ou de regra de negócio exige escopo próprio.
6. **Integração**. Após o primeiro merge, conferir o diff da outra frente contra a base integrada e repetir os percursos que atravessam a fronteira. Resolver conflitos pelo comportamento combinado. Não substituir o arquivo inteiro por uma das versões. Registrar o SHA testado, pendências e dono do próximo passo. Em regressão, isolar o último lote e corrigir ou preparar sua reversão sem apagar dados do autor. Seguir [Gitflow](../development/workflow.md) e as autorizações vigentes para commit, push, PR e merge.

### Fronteiras que costumam gerar conflito

| Ponto | Quem altera | Quem consome e como conferir |
| --- | --- | --- |
| Catálogo e navegador do Códice | 4 mantém catálogo. 7 altera apenas a apresentação da ficha e cronologia | 8 consome dados da consulta. Testar busca → ficha → voltar |
| Trama e aparições | 6 edita capítulos e vínculos. 7 lê aparições. 8 controla o vínculo rápido | Trocar POV e conferir capítulo, ficha e consulta no mesmo livro |
| Documento narrativo | 7 mantém campo e link. 8 mantém editor, histórico e retorno | Abrir documento salvo, editar, voltar à entidade correta |
| Metas | 5 lê progresso no Início. 9 edita preferências e meta da obra. 8 mostra contagem | Após salvar, verificar contagem no mesmo perfil e livro |
| Páginas iniciais, prévia e tipografia | 9 controla os formulários e a prévia. 8 controla a escrita | Comparar o mesmo capítulo. CSS de paginação compartilhado só em entrega coordenada |
| Testes de várias rotas | Codex mantém `phases34Worldbuilding`, `uiVisual`, `desktopWorkspace`, `panelWorkspaces` e respectivas imagens | Ambas as frentes executam. Usar arquivos específicos para novos casos de cada fase |

### Mensagem de reserva e passagem

Copiar este bloco para o canal combinado. O segundo agente confirma a lista antes de editar uma área limítrofe. Sem canal, seguir as áreas disjuntas e encaminhar divergências ao usuário.

```text
Fase e lote · responsável · estado (proposta / em execução / revisão / integrado)
Branch · caminho do worktree · SHA base · porta de prévia
Arquivos reservados, incluindo testes e imagens
Contrato consumido e contrato oferecido · decisões aprovadas e abertas
Cenário sintético · comandos e resultados · evidência disponível ao parceiro
Risco, impedimento ou conflito · próximo passo e responsável · SHA integrado se houver
```

## Critérios comuns a todos os lotes

- Ler [produto](../../PRODUCT.md), [identidade](../../DESIGN.md), [regras do frontend](../../src/AGENTS.md), [contratos por página](../frontend-design.md), [regras editoriais](../BUSINESS_RULES.md) e [qualidade](../ui-quality.md). Usar [mbw-design](../../.agents/skills/mbw-design/SKILL.md) no diagnóstico e [mbw-frontend](../../.agents/skills/mbw-frontend/SKILL.md) na implementação. Impeccable ajuda com crítica, hierarquia e auditoria quando disponível.
- Para uma direção nova, apresentar 2–3 referências verificadas com diferenças e recomendação, comparar alternativas com os mesmos dados e aguardar a escolha antes de implementá-la. Registrar a escolha e as rotas afetadas. Reutilizar aprovações existentes dentro do escopo.
- Medir antes e depois. Testar 800 × 600, 1440 × 900 e 1920 × 1080, claro/escuro, menu compacto/expandido, teclado, foco visível, movimento reduzido e redimensionamento com dados pendentes. Considerar a largura real do painel. Conferir conteúdo mínimo, longo, carregamento, ausência, erro recuperável e contexto arquivado quando aplicável.
- Manter EB Garamond nos títulos editoriais, Inter nos comandos, tokens dos dois temas e tipografia da obra. Reusar os componentes existentes. Rotas apenas compõem, arquivos TSX com até 70 linhas. Preservar URLs, permissões, contratos IPC, operação offline e salvamento confirmado. Não usar manuscritos ou backups reais.
- Cada lote entrega inventário de funções preservadas, comparação visual com dados equivalentes, testes dos casos novos e regressões indicadas no plano. Conferir as diferenças antes de aceitar PNGs. Identificar o que foi validado no navegador, em Tauri e em Windows separadamente.

### Execução sem compartilhar a prévia

Usar uma porta livre por worktree. Exemplo Bash para Codex com 32551 e Antigravity com 32571. No primeiro terminal de cada árvore, ajustar a porta e iniciar o servidor após conferir que está livre.

```bash
MBW_STATIC_DIR=dist-e2e MBW_STATIC_PORT=32551 node src/tests/run-static.mjs
```

No segundo terminal da mesma árvore, conferir que a página vem do build recém-gerado e usar a porta correspondente. Os comandos Playwright dos planos pressupõem essa variável quando há trabalhos simultâneos. Reiniciar o servidor após mudanças no código e encerrar o processo próprio ao finalizar.

```bash
export MBW_EDITOR_TEST_URL=http://127.0.0.1:32551
python3 scripts/ai_checks.py verify --scope frontend
npx playwright test --project=chromium --project=firefox adaptiveCatalog
git diff --check
```

Usar [matriz de CI](../development/ci-cd.md) conforme o impacto. Documentação isolada usa `python3 scripts/ai_checks.py verify --scope governance`. Contratos compartilhados exigem verificação dos dois escopos de aplicação. Uma execução bloqueada fica pendente.

## Instruções prontas para os agentes

**Codex** — Leia o índice e o plano 5. Confirme a revisão da Fase 4. Prepare a comparação Início → Livro com dados fictícios e reserve apenas os arquivos do Início. Coordene as decisões compartilhadas, preserve o trabalho do Antigravity e informe as interfaces de retorno que a Fase 6 precisa respeitar.

**Antigravity** — Leia este índice e o plano 7 por inteiro. Compare as propostas A e B com a ficha atual usando a personagem Ayla, um lugar e um conceito. Entregue primeiro a comparação visual, medidas e matriz de funções. Aguarde a escolha da composição antes de editar o produto. Preserve o catálogo da Fase 4 e comunique ao Codex qualquer necessidade em arquivos compartilhados. Não altere o editor, o Quadro de Trama ou a moldura global.
