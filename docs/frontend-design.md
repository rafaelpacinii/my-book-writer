# Desenvolvimento do frontend — My Book Writer

Contrato de UX/UI para o agente e para quem desenvolve o frontend. Leia junto de [src/AGENTS.md](../src/AGENTS.md) e dos [critérios de qualidade](ui-quality.md). Decisões explícitas do usuário prevalecem; protótipos antigos não substituem os contratos atuais.

## Revisão de páginas no Codex CLI

Use [mbw-design](../.agents/skills/mbw-design/SKILL.md) para planejar e comparar.
[Produto](../PRODUCT.md) descreve as tarefas e [identidade](../DESIGN.md) registra os
elementos protegidos. Este documento mantém as decisões específicas por rota.
A evolução visual cobre o conteúdo das páginas. Manter menu global e barra de título.

Com as skills pessoais instaladas, abra uma sessão na raiz e procure os nomes em
`/skills`. Sugestão de pedido para o piloto, sem autorização para editar a interface:

> Use $mbw-design e $impeccable critique para comparar Biblioteca e Códice com
> um resultado em 800 × 600. Mostre o que fica visível e proponha critérios de aceite.

Use $playwright-cli para explorar a prévia com dados fictícios. A suíte do projeto
continua responsável pelas regressões. Para reproduzir localmente, inicie a prévia
com `MBW_STATIC_DIR=dist-e2e node src/tests/run-static.mjs` em um terminal livre.
Em outro terminal, abra uma sessão descartável fora do repositório:

```bash
cd "$(mktemp -d)"
playwright-cli -s=mbw-design open http://127.0.0.1:3100/library --browser=chromium
playwright-cli -s=mbw-design resize 800 600
playwright-cli -s=mbw-design snapshot
playwright-cli -s=mbw-design goto http://127.0.0.1:3100/codex
playwright-cli -s=mbw-design snapshot
playwright-cli -s=mbw-design close
```

Encerre a prévia com Ctrl+C. Ferramentas pessoais são opcionais para compilar
e usar o aplicativo. A análise do Impeccable é manual, sem hooks automáticos.
Revise recomendações contra as decisões aprovadas antes de aceitar mudanças.

## Fase 13.1 — Códice contextual e barra lateral permanente (C03 v3 + C10) — 27/12/2026

O usuário aprovou a **Opção 3 — Híbrida Recomendada** e o **Adendo de acesso permanente ao Códice na barra lateral**:

- **Composição A (Compacta):** painel lateral contextual (`ContextualCodexPanel`) com seletor hierárquico de abrangência, busca unificada, grupos deduplicados e criação rápida sem sair da escrita; faixa de retomada `Continuar escrevendo` na raiz da Biblioteca (`LibraryResumeStrip`, compartilhando `useWritingResume` com o Início) e botão `+ Novo` no cabeçalho da coleção (sem cartão tracejado permanente em acervos preenchidos).
- **Composição B (Editorial):** visualização de ficha dentro do painel (retrato ou iniciais nítidas em `30 × 30 px`, atributos, resumo e vínculo ao capítulo) e ambiente expandido em `/codex` com barra superior (`Voltar ao capítulo`/`Voltar ao projeto`, `<h1>` `Códice`, seletor de contexto) e menu lateral de 4 seções (`Visão geral`, `Enciclopédia`, `Linha do tempo`, `Personalização`).
- **Acesso permanente na barra lateral:** `Início` → `Biblioteca` → `Códice` (`BookMarked`), acima dos `Livros recentes` recolhíveis. Quando não há projeto aberto, permanece visível com `aria-disabled="true"` e tooltip explicativo acessível por mouse, teclado e toque. Em rotas com projeto, o botão alterna o painel à direita (`[Menu] [Capítulos] [Editor] [Códice]`), preservando `data-codex-active` independente de `aria-current`. Foram removidos `<ProjectNav>` redundante e o botão duplicado de Códice na barra convencional expandida do editor (preservando acesso no modo foco, no menu `Mais` em telas estreitas, no atalho `Mod+Shift+K` e nas ações de seleção).
- **Evidências visuais (gitignored):** galeria comparativa A/B em `docs/testes/fase-13-1/galeria.html` (72 capturas) e capturas da aplicação real em `docs/testes/fase-13-1/aplicacao.html` (40 capturas, incluindo ajustes pós-revisão na capa de `LibraryResumeStrip` e nas iniciais `.avatarCompact`). Baselines `library-catalog-{light,dark}-chromium-linux.png` revistos e atualizados.

## Fase 11 — Movimento global e feedback de interação (C01 v1) — 25/12/2026

Gramática compartilhada em `src/components/shared/interactions.css`, `src/styles/globals.css`, primitivas em `src/components/ui/` e CSS da moldura global, preservando integralmente paleta, tipografia e geometria (barra superior de 48 px e menu lateral de 48/216 px).

- **Tokens:** `--motion-fast` (`120ms`, controles), `--motion-normal` (`180ms`, capas e miniaturas), `--motion-enter` (`200ms`, painéis, menus e diálogos), `--motion-ease` (`cubic-bezier(.2, 0, 0, 1)`), `--motion-ease-out` (`cubic-bezier(.16, 1, .3, 1)`) e sombras semânticas `--motion-shadow-control`, `--motion-shadow-card` e `--motion-shadow-cover` ajustadas por tema.
- **Variantes `[data-motion]`:** `primary` (elevação óptica com sombra), `secondary`/`outline` (contorno progressivo), `ghost` (superfície suave), `danger` (contraste semântico sem tremor), `link` (sublinhado progressivo com `text-underline-offset`), `nav`/`back`/`forward`/`expand`/`toggle`/`icon` (micro-deslocamento apenas no ícone filho em voltar/avançar), `card` (na superfície interna, nunca no contêiner externo de arraste), `handle` (cursor `grab`/`grabbing`), `tab`/`filter`/`list-item`, `thumb` (escala interna `<= 1.03` em `overflow: hidden`) e `panel`/`menu`/`dialog` (entrada única breve de 200 ms, sem cascata por item).
- **Suspensão durante arraste (C01 ↔ C02):** sob `body[data-drag-active="true"]`, `[data-drag-active="true"]` na coleção ou `[data-dragging="true"]` no item externo `[data-drag-id]`, elevação, sombra de hover e `transform` em cartões, capas (`.book-object`), miniaturas e alças ficam suspensos. Destinos ativos `[data-drop-active="true"]` recebem contorno e fundo suaves sem `transform`.
- **Ponteiro, teclado e movimento reduzido:** transformações de ponteiro ficam protegidas por `@media (hover: hover) and (pointer: fine)`; `:focus-visible` cobre controles nativos e papéis ARIA (`button`, `link`, `tab`, `menuitem`, `option`, `switch`, `checkbox`, `radio`, `combobox`, `summary`); controles desabilitados/ocupados permanecem visualmente neutros; `@media (prefers-reduced-motion: reduce)` remove animações, transições e deslocamentos mantendo estados imediatos equivalentes de cor, borda e superfície.

## Fase 8 — Escrita, consulta, revisão e versões — 25/12/2026

O usuário aprovou a **Opção A** para `/books/editor`, `/books/versions` e `/codex/editor`, mantendo as ferramentas diretas na barra em largura ampla, `Mais` compacto em janelas estreitas e estado de salvamento/modo de visualização no rodapé.

- **`/books/editor`:** barra única com formatação e ações diretas (`Códice`, `Revisão`, `Histórico`, `Diagramação`, `Ver livro`, `Modo foco`) em largura ampla e menu `Mais` em estreita; rodapé concentra contagem, meta discreta, `EditorSaveIndicator` e alternância `Contínuo`/`Paginado`. A consulta rápida do Códice preserva texto, seleção e retorno de foco (inclusive no modo foco), aplica `inert` sobre a área coberta em sobreposição estreita (`< 980 px`) e fecha camadas por `Escape` (detalhe → busca → painel).
- **Revisão e versões (`/books/editor`, `/books/versions`):** proteção de sobreposição e `Escape` em camadas nos painéis de Revisão (sem fechar quando um menu `<details open>` ou diálogo está aberto) e Histórico; diff legível sem depender apenas de cor (`underline` pontilhado + `sr-only` em adições, `line-through` + `sr-only` em remoções); cabeçalho de versões com retorno direto ao editor e confirmação explícita de restauração preservando cópia de segurança.
- **Documento narrativo (`/codex/editor`):** reutiliza `EditorToolbar` no cabeçalho e `EditorSaveIndicator` no rodapé de status, histórico com sobreposição estreita e `Escape` em camadas, marcadores de diff independentes de cor e confirmação modal para restauração (com cópia de segurança) e exclusão de versões.

## Fase 9 — Criação, configurações e preparação do livro — 25/12/2026

Integrada em `develop` via PR #136 com aprovação da **Opção A — Caderno Editorial por Seções com Coluna de Resumo** para `/`, `/auth`, `/books/new`, diálogos de Série/Universo, `/books/settings`, `/settings`, `/books/front-matter`, `/books/preview` e `/books/export`. Cada bloco informa escopo (`Este dispositivo`, `Este perfil`, `Esta obra`, `Apenas esta saída`) e momento de gravação (imediato vs. confirmação), harmoniza `Novo livro` e `Configurações do livro`, isola meta da obra e zona de perigo, sinaliza a dependência Copyright/Folha de rosto e preserva `bookId` em todas as entradas e retornos.

## Fase 7 — Dossiê editorial e Linha do Tempo — 25/12/2026

O usuário aprovou a **Opção A — Dossiê Editorial com Resumo e Referências Laterais** (com as 5 melhorias de UX propostas e o layout cronológico em 2 colunas da Fase 7.5), substituindo a coluna esquerda fixa de Galeria + Identidade em `/codex/sheet` e mantendo intactos a moldura global, os catálogos da Fase 4 (`/library`, `/codex`) e `/codex/editor`.

- **`/codex/sheet` (Resumo compacto no topo):** retrato (`56 × 72 px` para personagem) ou miniatura (`80 × 56 px` para lugar/conceito) clicável para abrir a galeria sem empurrar o conteúdo (deslocamento `<= 24 px` entre 0 e 1 imagem), título único `<h1>` em EB Garamond, tipo/papel/status/tags em uma faixa coesa, resumo com leitura expansível (`Ler resumo` / `Ocultar resumo`), indicadores independentes de rascunhos não salvos (`Identidade não salva` e `Campos não salvos`) e botão `Editar identidade` sob demanda.
- **`/codex/sheet` (Dados da ficha como eixo principal):** fichas preenchidas abrem em modo de consulta limpa (pares rótulo/valor com badges de tags, barra de escala e links clicáveis) com alternância explícita `Editar campos` / `Concluir edição` preservada entre trocas de aba; fichas recém-criadas/vazias iniciam prontas para preenchimento. Quando há mais de 6 categorias (até 64), o botão `Todas (N)` abre o índice filtrável com retorno de foco.
- **`/codex/sheet` (Referências laterais e modo estreito):** em container `>= 1040 px`, a trilha direita (`288 px`) reúne prévia da Galeria, Aparições no manuscrito (com estado de erro e `Tentar novamente` distinto de vazio) e Vínculos entre fichas; abaixo de `1040 px`, o dossiê passa para 1 coluna com faixa compacta de atalhos (`Galeria`, `Aparições`, `Vínculos`) abrindo um painel local único com `Escape` em camadas (fecha modais e popovers internos antes do painel) e preservação integral de rascunhos.
- **`/codex/timeline` (Fase 7.5):** grade cronológica em 2 colunas (`152 px` para Era/Data ficcional livre à esquerda + eixo vertical contínuo e card editorial à direita com título em EB Garamond, descrição limitada a `66 ch`, chips navegáveis de entidades e reordenação manual preservada); abaixo de `760 px`, a Era empilha acima do título sem overflow horizontal.

## Início · Estúdio de escrita

Na Fase 5, em 25/12/2026, o usuário escolheu a composição B para `/home`.
Manter a saudação e os atalhos na faixa local. A capa da obra fica à esquerda,
junto ao título, autoria, última atualização e “Retomar meu livro”. O destino
é o detalhe da obra por ID. Não inferir o último capítulo pelo horário do livro.

- Usar a ordem de atualização da Biblioteca, com desempate por título e ID.
  Mostrar a primeira obra em destaque e até três outras em “Outras obras recentes”.
  O atalho da Biblioteca acompanha a seção ou volta à saudação quando ela não existe.
- Exibir metas configuradas ao lado da obra em largura útil acima de 1040 px
  e abaixo dela em janelas menores. Preservar números e indicação visual.
  Até 660 px úteis, os recentes formam uma lista. Sem livros, oferecer uma
  única criação, com ilustração de livro aberto e sem capa de obra simulada.
- Separar recuperação de capa e abertura do livro. Ao voltar pelo histórico,
  recuperar o foco pelo destino original quando disponível. Após nova tentativa,
  levar o foco à ação principal ou à recuperação do erro.
- Comparar menu compacto e expandido nos dois temas com o
  [plano do Início](ux/05-inicio.md) e [regressões](../src/tests/e2e/homeResume.spec.ts).

## Códice: catálogo visual e dossiê — 27/10/2026

O usuário aprovou a **opção A — catálogo visual + dossiê**, orientada pela [galeria do Craft](https://www.craft.do/blog/craft-update-3-3-9). Esta decisão substitui a lista permanentemente aberta aprovada em 25/10, preservando as cores, serifas e superfícies editoriais da aplicação.

- `/codex`: filtros locais à esquerda, com contexto Universo/Livro, tipos e contagens disponíveis e busca. O catálogo fluido usa grade/lista, “Suas fichas (x)” e um card “Nova ficha” na primeira posição, do mesmo tamanho dos demais. Os cards mostram imagem principal ou composição tipográfica, nome, papel/classificação, resumo e status reais. A contagem não inclui a criação.
- `/codex/sheet`: o nome da entidade assume o cabeçalho principal. A ficha ocupa a largura disponível; galeria e identidade ficam à esquerda e categorias/campos à direita. Em painéis estreitos, as colunas se empilham. A imagem vazia tem altura reduzida para aproximar a identidade; imagens existentes mantêm proporção com `object-contain`.
- “Ver fichas” abre o navegador sob demanda. Fechá-lo não desmonta os formulários; selecionar outra entidade o recolhe e reinicia a rolagem do dossiê. Busca, tipo, contexto e grade/lista permanecem no layout compartilhado; voltar ao catálogo restaura sua rolagem durante a sessão, inclusive pelo histórico.
- Contexto e entidade continuam na URL e na barra de título. A barra local da ficha contém retorno e “Ver fichas”, sem repetir o cabeçalho grande do hub. Trocas de ficha, contexto, tipo e saídas continuam protegidas contra descarte acidental de rascunhos.
- Gerenciamento de categorias, campos e modelos usa menus contextuais acessíveis com Escape e restauração de foco. Salvar identidade e salvar campos continuam explícitos e independentes. Estados vazios, erros recuperáveis, consulta de contextos arquivados e persistência local mantêm seus contratos.
- Janelas estreitas permitem recolher contexto/filtros; com o navegador de fichas aberto, ele ocupa temporariamente a área de trabalho sem desmontar o dossiê. A moldura global permanece distinta das superfícies locais. Movimento usa os tokens compartilhados e respeita movimento reduzido.

O editor em `/codex/editor` já oferece escrita focada, salvamento automático
e histórico recolhível. Comparar esses controles com os do manuscrito, respeitando
as diferenças de paginação e revisão. A cronologia fica em `/codex/timeline`.

## Lateral com retomada — 27/10/2026

O usuário escolheu os cards **abaixo dos filtros**, para preservar a posição dos controles. Referência fornecida: [AI Model Catalog Cards — Dark, por Dmitry Sergushkin](https://dribbble.com/shots/27230217-AI-Model-Catalog-Cards-Dark), aproveitando a composição horizontal e a hierarquia de informações, com a paleta e a tipografia editorial do aplicativo.

“Retome suas histórias” apresenta até três livros atualizados recentemente no escopo aberto: todo o perfil na raiz, livros do Universo ou volumes da Série. Usa `Book.updated_at`, que também acompanha salvamentos de capítulos; não representa frequência de edição. Busca, formato, ordenação e tipo do catálogo não alteram esses atalhos. Os cards mostram a capa real ou automática, título, autor e atualização; o link abre o detalhe do livro. O botão de recuperar capa permanece independente da abertura. A lateral mantém rolagem em janelas baixas e pode ser recolhida em janelas estreitas, sem forçar a largura do catálogo.

Todos/Livros/Séries/Universos permanece montado em uma única linha, com posições constantes. Na raiz, os quatro tipos estão habilitados; no Universo, Universos fica desabilitado; na Série, Séries e Universos ficam desabilitados. Um tipo incompatível herdado da navegação passa a Todos, sem alterar o escopo. Não restaurar a árvore lateral removida nas iterações seguintes ao primeiro explorador.

O painel de detalhes da Biblioteca foi removido a pedido do usuário: as informações já estão no card convencional. O catálogo usa o espaço restante da janela, sem uma terceira coluna ou faixa de inspeção. Clicar na capa ou no título abre o livro; ações de configuração, movimentação e demais opções continuam no menu do card. A lateral mantém apenas filtros e atalhos recentes, inclusive no modo recolhível.

## Histórico da Biblioteca — 25/10/2026

A revisão de 27/10 acima substituiu a árvore e seus atalhos pela lateral de filtros e retomada. Os trechos sobre a árvore abaixo documentam a composição anterior.

Opção A, explorador suave, com referência na [lateral do Eagle 4](https://en.eagle.cool/blog/post/eagle4). Preservar as cores e a tipografia editorial da aplicação. A navegação usa seleção discreta, ícones leves e níveis progressivos de 18 px para Universo → Série → Livro, com espaço fixo para setas em todos os níveis. Mostrar também livros diretos do Universo, séries independentes e livros avulsos conforme os vínculos reais.

A lateral local mede 360 px, com árvore e filtros separados por uma divisória sutil e rolagem própria. O seletor de tipo fica em uma única linha no topo, no lugar do antigo link “Todo o acervo”; busca, formato, ordenação, agrupamento e limpeza continuam na lateral. O topo do catálogo contém “Seu acervo (x itens)” e grade/lista; a contagem reflete o escopo e os filtros, sem incluir o card de criação. Em janelas estreitas, “Navegação e filtros” abre esses controles acima do catálogo. Não apresentar “Coleções” como uma configuração disponível. Títulos dos grupos, Filtros e labels dos seletores usam 12 px, negrito e foreground.

Biblioteca, Universo e Série compartilham a composição de PageHeader, sem botões de criação no cabeçalho local. Universo e Série preservam edição direta de nome e descrição; a descrição inicia com uma linha e pode ser expandida pelo usuário. Conforme a revisão de 27/10, a capa abre o livro diretamente e o painel de detalhes foi removido.

A criação usa um card do mesmo tamanho dos demais, sempre na primeira posição, em grade, lista, agrupamento, busca ou estado vazio. Seu popover mantém as opções válidas no contexto. A lateral oferece atalhos de criação com ícones, conforme a referência de explorador do VS Code fornecida pelo usuário; Livro herda o escopo, Série recebe o Universo atual (ou o da Série selecionada), e Universo é criado na raiz.

Na proposta anterior, a árvore permitia mover por arraste: livros e séries são origens; séries e universos são destinos válidos conforme o domínio. Soltar um livro diretamente sobre um Universo retira o vínculo da Série; sobre uma Série independente, retira o Universo anterior; sobre “Livros avulsos”, remove ambos. O grupo permanece disponível mesmo vazio. Os cards e os diálogos de mover conservam o fluxo existente de associação, e a persistência continua no backend/API local com publicação de invalidação. Erros mantêm a origem, permitem nova tentativa e não descartam capítulos.

## Processo antes de uma tela nova

1. Identificar a tarefa do escritor, a rota de entrada, os dados reais disponíveis e a ação principal. Consultar o roadmap e o código existente.
2. Inspecionar Home, Biblioteca e componentes compartilhados para reconhecer o que já pertence à identidade do aplicativo.
3. Apresentar 2–3 referências verificadas com links diretos para interfaces, imagens do produto ou estudos concretos. Explicar o padrão aproveitável, o custo de adaptação e a opção recomendada. Não usar resultados de busca como se fossem uma referência específica.
4. Colocar os links na mensagem normal, fora da caixa interativa de opções. As opções devem ter apenas nomes curtos. Esperar uma escolha real antes de implementar o visual dependente dela; investigar dados e contratos pode continuar.
5. Registrar a escolha e seu escopo aqui. Uma escolha aprovada pode orientar as telas incluídas nesse escopo; ajustes rotineiros de consistência não exigem nova aprovação. Uma tela nova recebe referências adequadas à sua tarefa, mesmo que preserve a direção geral.
6. Antes de codificar, descrever brevemente a composição: cabeçalho, ações, ferramentas, conteúdo, estados e adaptação à janela. Reutilizar componentes; implementar e validar o fluxo completo.

Formato de apresentação ao usuário:

> Referência A — link clicável e padrões que vamos aproveitar.
>
> Referência B — link clicável e diferenças relevantes.
>
> Recomendo A porque atende à tarefa e preserva a identidade existente.

Em seguida, oferecer a escolha A/B, sem repetir URLs dentro dos controles interativos. Se a referência estiver indisponível, oferecer outra verificada. Não instalar dependências, copiar identidade alheia ou adicionar serviços externos apenas para reproduzir uma imagem.

## Referências para a direção geral

**Direção aprovada em 25/10/2026: A · Editorial acolhedor, inspirado no Craft.** Escopo desta padronização: Home, Biblioteca, hub e ficha do Códice, além de estrutura e interações compartilhadas. Preservar a paleta e as serifas atuais; usar a largura útil da janela e movimento discreto. A implementação não reproduz literalmente a interface do Craft.

As alternativas abaixo formam o registro de referências apresentado para essa escolha. Para novas telas, apresentar referências específicas antes de implementar, conforme o processo acima.

| Opção | Referência | Padrões a avaliar |
| --- | --- | --- |
| A · Editorial acolhedor | [Craft — barra lateral e refinamentos de interface](https://www.craft.do/pt-BR/blog/craft-update-3-4-2) | Composição de documentos, organização lateral e painéis; evoluir as serifas, cores e superfícies atuais. |
| B · Escrita minimalista | [Bear — imagens da interface para Mac](https://bear.app/) | Redução de ruído e separação entre navegação, coleção e escrita. |
| C · Estúdio de produção | [Scrivener — organização do manuscrito e pesquisa](https://www.literatureandlatte.com/scrivener/overview) | Densidade de ferramentas, múltiplos painéis e acesso ao material de apoio. |

Observar as imagens das interfaces dos aplicativos, não a estrutura comercial de suas páginas. As referências orientam decisões; não são modelos para reprodução literal.

## Composição aprovada para Biblioteca e Códice

Na Fase 4, a grade adaptável (A) é a composição inicial. O seletor de lista (B)
mantém a busca, o contexto e os resultados. A Biblioteca respeita a preferência
salva. No Códice, abrir uma ficha e voltar preserva a visualização da sessão.
A lista de resultados e o navegador “Ver fichas” do dossiê têm funções distintas.

As duas páginas usam título local compacto, contagem junto ao título dos
resultados e criação na primeira posição, com borda tracejada. A grade usa
360 px de lateral e recolhe os filtros até 952 px de largura útil. A lista usa
320 px e recolhe até 740 px. Medir depois do menu global. Em 800 × 600 com
menu compacto, o primeiro título deve aparecer sem rolar nos dois modos.

Em 25/10/2026, o usuário escolheu o explorador da Biblioteca inspirado no [Eagle](https://en.eagle.cool/) e a lista com ficha ao lado para o Códice inspirada no [Bear](https://bear.app/). A revisão de 27/10 removeu o painel redundante de detalhes da Biblioteca. Essas composições preservam a direção editorial acolhedora já aprovada.

- **Biblioteca:** navegação contextual por Universos e Séries, acervo em grade/lista e lateral com filtros e livros recentes. Capa e título abrem o livro diretamente. Informações e ações ficam nos cards convencionais, sem painel adicional. Mover/reordenar permanece disponível.
- **Códice:** a revisão de 27/10 substituiu a lista permanente por catálogo visual e dossiê; a lista compacta permanece acessível por “Ver fichas”. O layout compartilhado preserva busca, exibição e rolagem do catálogo. A URL continua identificando contexto e entidade, inclusive em recarga e histórico. Links, troca de contexto e abas passam pela mesma proteção de rascunhos.
- **Painéis:** cabeçalhos compactos, rolagem independente e superfícies locais distintas da navegação global. O corpo de uma ficha se adapta à largura do seu painel, não apenas à largura total da janela.
- **Janelas estreitas:** a lateral de filtros e retomada da Biblioteca pode ser recolhida. No Códice, “Ver fichas” alterna entre a lista e a ficha sem desmontar o rascunho.

A identidade compartilhada permanece nos tokens, fontes, controles, estados e comportamento. A composição varia com a tarefa; a Biblioteca explora o acervo e o Códice desenvolve uma entidade por vez.

## O espaço pertence à tarefa

Ser desktop depende da organização das ferramentas, continuidade da navegação, atalhos, resposta e uso da janela. A tecnologia de renderização não impõe uma composição de site.

| Área | Regra de largura | Exemplos |
| --- | --- | --- |
| Trabalho e coleções | Ocupar a largura útil, com margens do shell; crescer por colunas ou painéis, sem limite global centralizado. | Biblioteca, hub/ficha do Códice, capítulos. |
| Formulários | Manter a área externa fluida. Limitar grupos de campos quando a leitura exigir ou distribuí-los em colunas coerentes. | Identidade, preferências, metadados do livro. |
| Leitura e escrita | Limitar a coluna de texto para conforto; no manuscrito contínuo, aproximadamente 62–72 caracteres por linha. | Editor, documentos narrativos, textos de ajuda. |
| Página impressa | Respeitar formato, margens e zoom do livro. | Editor paginado e prévia. |
| Diálogo | Limitar a largura pelo conteúdo e manter altura/rolagem acessíveis. | Confirmações e criações rápidas. |

`max-width` continua útil nas três últimas situações e em campos específicos. Não deve ser a decisão automática para o aplicativo inteiro. Não esticar parágrafos de leitura só porque a janela é larga.

Usar `PageContent` para a estrutura comum e `AppShell` para moldura, margens e rolagem. Evitar padding e contêineres centrais duplicados por rota. Grades devem responder à área disponível, inclusive ao expandir a lateral; a quantidade de colunas deve crescer com a janela, sem transformar cards em banners.

Preservar a barra de título de 48 px, a lateral compacta de 48 px e a expandida de 216 px. O caminho contextual fica na barra de título. Janelas estreitas precisam continuar operáveis com o menu compacto, quebra das ferramentas e rolagem vertical, sem ocultar ações essenciais.

Barra de título e menu principal compartilham o token `--app-chrome`, com tom próprio mais escuro que a área de trabalho em ambos os temas. Essa moldura identifica a navegação global. Painéis locais, como a lista de capítulos, usam `surface` e precisam permanecer visualmente distintos da moldura, inclusive com o menu expandido. Não reutilizar `--app-chrome` nos painéis de uma funcionalidade.

## Identidade e componentes compartilhados

Os tokens efetivos estão em `src/styles/globals.css` e `src/lib/branding/tokens.css`; não copiar cores antigas de protótipos para JSX. Fontes, ícones e recursos visuais devem continuar disponíveis offline.

| Responsabilidade | Ponto de reutilização |
| --- | --- |
| Moldura, navegação e rolagem | `AppShell`, barra de título, menu existente. |
| Estrutura de tela | `PageContent`; o shell fornece as margens. |
| Título, apoio e ação principal | `PageHeader`; exceções funcionais, como título editável de coleção, mantêm a mesma hierarquia. |
| Botões, campos e diálogos | `src/components/ui/`; não criar uma nova aparência para cada feature. |
| Carregamento e erro | `LoadingRegion`, `Skeleton`, `ErrorState`. |
| Comportamento e persistência | Hooks e clientes IPC tipados existentes; regras de negócio e acesso nativo permanecem no Rust. |

Na identidade atual, EB Garamond/`font-display` identifica títulos editoriais e Inter identifica controles e descrições. A tipografia configurável do manuscrito tem contrato próprio. Uma nova feature não escolhe outra fonte, família de ícones, raio ou cor de seleção por conta própria.

Usar Lucide para ícones de interface, normalmente 16–20 px. Ícones decorativos ficam fora da árvore acessível; ações só com ícone exigem nome acessível e dica no foco/hover. Botões principais têm rótulos claros; ações destrutivas ficam separadas e têm confirmação quando necessário.

Um cabeçalho deve responder “onde estou?” e “o que posso fazer aqui?”. O seletor de Universo/Livro explicita o contexto do Códice; sua hierarquia visual deve conversar com os filtros da Biblioteca. Evitar repetir o caminho da barra de título dentro da página.

Cards e estados vazios preservam superfícies, bordas, raios e tipografia da aplicação. A identidade vem desses padrões compartilhados; os campos e ferramentas variam conforme a tarefa. Não inventar estatísticas, ações sem efeito ou progresso para preencher espaço.

## Estados e facilidade de uso

Antes da implementação, definir:

- **Carregando:** reservar a geometria, usar `aria-busy` e o atraso já previsto em `LoadingRegion`. Não impor espera mínima.
- **Com dados:** mostrar contexto, quantidade real, busca/filtros e ações consistentes. Preservar o conteúdo durante revalidação.
- **Vazio:** explicar o próximo passo e oferecer uma ação útil. Distinguir ausência de dados, ausência de contexto e busca sem resultados.
- **Erro:** mensagem compreensível, nova tentativa e preservação dos dados/drafts. Não tratar erro como lista vazia.
- **Teclado:** ordem de foco previsível, foco visível, Escape, retorno ao acionador e semântica correta de abas/diálogos.
- **Janela estreita:** títulos longos quebram, ferramentas se reorganizam e conteúdo não cria rolagem horizontal acidental.

Mantenha o vocabulário do produto: Biblioteca, Universo, Série, Códice, Personagem, Lugar e Conceito. Use o mesmo rótulo para a mesma ação nas diversas rotas.

## Movimento como feedback

Centralizar tempos e curvas em `src/components/shared/interactions.css`. Preferir CSS para os padrões simples já atendidos pelo navegador. Uma biblioteca de animação exige uma necessidade concreta que os padrões existentes não resolvam.

| Movimento | Tempo de referência | Intenção |
| --- | --- | --- |
| Cor, borda e foco de controles | 120 ms | Tornar hover e seleção perceptíveis sem atrasar o clique. |
| Transformação discreta de capa | 180 ms | Explicar que o card abre um objeto; retornar suavemente ao sair. |
| Entrada de diálogo/popover | 200 ms | Mostrar a nova camada com deslocamento curto e opacidade. |

Transições devem poder inverter no meio do percurso e terminar sem deixar o elemento deslocado. Animar propriedades específicas; evitar `transition-all`, altura/largura em cada interação e atrasos acumulados em listas. Não animar cada card ao digitar na busca.

Não remontar o editor, os formulários ou o shell para produzir transições. Não atrasar salvamento, navegação, feedback de erro ou desbloqueio de controles para “esperar a animação”. Uma animação nunca deve ocultar conteúdo pendente de uma requisição.

Com `prefers-reduced-motion: reduce`, remover transições e animações decorativas, incluindo skeletons, mantendo o conteúdo e o feedback textual completos. Não adicionar animações de página em toda navegação; priorizar interações e camadas locais. Animações complexas só se explicarem uma mudança que a versão simples não comunica bem.

## Revisão e entrega

- Executar `npx tsc --noEmit`, `npm run lint`, `npm run check:ui` e `npm test`.
- Para mudanças visuais/interativas, executar os cenários Playwright pertinentes sobre uma exportação estática atualizada. Inspecionar imagens alteradas antes de aceitar referências novas.
- Conferir temas claro/escuro, teclado, movimento reduzido, janelas estreitas e desktop amplo. Para áreas fluidas, incluir 1920 px ou mais; verificar também expansão da lateral.
- Exercitar estados e ações afetados; não se limitar a uma captura com dados preenchidos.
- Informar exatamente o que foi executado. Testes no navegador com ponte Tauri simulada não comprovam comportamento real no gerenciador de janelas.
- Entregar resumo, limitações materiais e comandos Git com arquivos explícitos. Não fazer commit, push ou PR sem solicitação.

## Relação com documentos anteriores

Este contrato define o processo atual de desenvolvimento e decisão visual. [UI Quality](ui-quality.md) contém critérios de aceite e verificação; o [guia de implementação original](guia-implementacao-ui.md) e o [protótipo](prototipo-ui/README.md) preservam o histórico e as referências de composição. Em caso de divergência, aplicar a decisão explícita mais recente e atualizar o contrato afetado, sem reescrever requisitos de domínio para imitar uma referência.

## Livro, capítulos e Quadro de Trama · 25/12/2026

Na [Fase 6](ux/06-livro.md) o usuário escolheu **B**, com a capa do Início
junto à identidade da obra em `/books/view`. A capa usa o mesmo `BookObject`
da Biblioteca. Título em EB Garamond, autoria, formato e fonte precedem os
atalhos de cronologia, páginas iniciais, configurações e exportação. A moldura
global permanece compartilhada. Em janelas estreitas as ações passam para
baixo da capa, conforme a largura disponível na página.

- A grade segue a ordem do manuscrito. “Novo capítulo” acompanha o seletor
  de vista e, quando a obra está vazia, aparece no convite para começar.
  O primeiro cartão é o primeiro texto. Capítulos especiais exibem o tipo
  sem consumir a numeração regular. O título abre o editor. O botão de
  opções é independente e oferece comandos equivalentes ao arraste.
- O quadro usa a mesma identificação editorial e agrupa por estágio. Cabeçalhos
  e contagens acompanham cada grupo em quatro, duas ou uma coluna. Uma troca
  de estágio mantém a ordem e os vínculos do capítulo. A edição completa
  preserva a sinopse e os vínculos no diálogo quando o salvamento falha.
- O detalhe aceita `bookId` e o alias `id`. Os atalhos usam `bookId` e o
  editor também recebe `chapterId`. Na navegação interna, a vista e o último
  capítulo usado ficam em memória por obra. Se ele tiver sido excluído,
  recuperar o vizinho pela posição ou o comando de criação na obra vazia.
  Reabrir o aplicativo inicia uma nova sessão.

## Biblioteca e Códice por projeto · 27/12/2026

O usuário aprovou capas e retratos da composição A na Biblioteca, Visão geral e Enciclopédia. Na Linha do tempo e em Modelos, aprovou a lista compacta e prévia da composição B. O seletor espacial e a entrada global foram retirados do fluxo. O menu contextual da Biblioteca oferece acesso direto ao Códice de uma obra. Os componentes usam tipografia, cores e movimento de PRODUCT.md e DESIGN.md.

A navegação local reúne Manuscrito e Códice para livros, Volumes e Códice para séries, Obras e Códice para universos. A Consulta rápida abre o Códice completo no mesmo livro e a ação Retomar capítulo recupera a posição de leitura registrada durante a sessão. O acervo efetivo aparece no cabeçalho do Códice.

A revisão Impeccable comparou as duas composições com dados sintéticos nos temas claro e escuro em 800 × 600 e 1440 × 900. A revisão da aplicação ajustou a prévia de cronologia e modelos para aparecer ao lado da lista em 800 px, ampliou as capas na Visão geral e preservou a opção de lista na Enciclopédia. A largura da janela define a disposição. Os filtros e a navegação continuam disponíveis via teclado.
