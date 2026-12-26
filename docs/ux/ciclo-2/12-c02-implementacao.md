# Fase 12 · Inventário, contrato e verificação

Base da rodada 0 e 1 `a5c9b550e2945658d1fc6fb76513f00ad797ace3`, conferida no
`develop` remoto e no registro do Antigravity. Escopo frontend com os IPCs atuais.
R05, R01, BR-001–004 e BR-007.

## Inventário da base

| Gesto ou destino | Regra e equivalente | Gravação e prova existente |
|---|---|---|
| Livro avulso ou volume → cartão de série | Anexa ao fim. Série no mesmo universo herda a associação. O diálogo Mover livro usa a mesma regra de vínculo. | `update_book` → serviço/repositório de livros e série → SQLite. `libraryExplorer`, `librarySeries` |
| Livro → cartão de universo, segmento do caminho ou opção da lista de coleções | Cartão adiciona o universo preservando série compatível. Segmento e opção direta removem vínculo de série conforme o destino. Raiz limpa os dois vínculos. Coleções vazias são destinos. | `libraryMoveInput`, `update_book`. `libraryExplorer`, `librarySidebarMove`, `libraryUniverses` |
| Série → universo, caminho ou raiz | Séries aceitam esses pais. Séries dentro de séries e universos como itens móveis ficam fora das opções. Volumes acompanham a série. | `librarySeriesMoveInput`, `update_series` → transação de séries. `libraryExplorer`, `librarySidebarMove` |
| Volume → volume dentro da série | Ordem manual da série, independente do seletor A–Z do catálogo. Busca e filtro de formato suspendem inserção por arraste. Antecipar/Adiar movem pelo ID vizinho na sequência completa. | `reorder_series_books` recebe todos os IDs e renumera em transação. `librarySeries` |
| Capítulo → posição no manuscrito ou na lateral do editor | Sequência comum para todos os tipos. Menu do manuscrito mantém Mover para cima/baixo. Capítulos especiais preservam tipo e não consomem numeração regular. | `reorder_chapters` → transação de capítulos. `bookWorkspace`, `liveReorder`, `editorChrome` |
| Capítulo → estágio no quadro | Ideia, Rascunho, Revisado e Finalizado são destinos. O seletor de Status permanece. O quadro preserva a sequência editorial, inclusive ao mudar para um estágio vazio. | `update_chapter_plot_metadata` por ID, mantendo ato, sinopse, POV, local e vínculos. `bookWorkspace`, `liveReorder` |
| Arquivo → capa na criação e configurações | Drop HTML lê FileList, valida PNG/JPG/WebP e limite de 25 MiB. Seletor de arquivos mantém a mesma validação. Alteração no formulário ainda precisa da confirmação própria. | `CoverDropZone`, `useCoverUpload`, `liveReorder`. Configuração Tauri mantém `dragDropEnabled: false` para o fluxo HTML. |
| Seleção de texto, links e arraste da janela | O editor conserva seleção e atalhos. Os títulos abrem seus destinos. A moldura segue com `data-tauri-drag-region`. | Sem operação de ordenação. `liveReorder`, `editorChrome`, `titlebar` |
| Categorias, campos, galeria e cronologia | Controles próprios de mover/reordenar quando oferecidos e operações de domínio existentes. A fase 12 fornece o motor e os exemplos a seguir. | Adoção nas fases 14, 15 e 17. Atlas trata coordenadas e ordem de camadas separadamente. |

A Biblioteca raiz e a visão de universo têm ordenação derivada de catálogo. A
inserção manual só existe para a sequência persistida de volumes dentro da série.
A lateral da Biblioteca contém filtros e retomada. O caminho e seus menus
concentram os destinos de coleção.

## C02 v1

O tipo em `src/hooks/drag/intent.ts` identifica `id`, `from`, `to`, `anchor`,
`side` e `kind` (`order`, `move` ou `stage`). Para ordenar, `anchor` é o ID
vizinho e `side` é `before` ou `after`. Para mudar de contêiner sem posição
explícita, use `anchor: null`. Identificadores de coleção devem distinguir
entidades de escopos diferentes. `projectOrder` conserva a lista original quando
o ID, a âncora ou o resultado não justificam alteração.

```ts
const fixture = { id: "c1", from: "book", to: "book", anchor: "c2",
  side: "after", kind: "order" } satisfies DragIntent;
// projectOrder(["c1", "c2"], fixture) → ["c2", "c1"]
```

`useDragSensor` recebe resolução por ponteiro, avanço por teclado, anúncio e
confirmação assíncrona. A confirmação recebe uma única intenção. `false` ou uma
rejeição sinaliza falha. `useLiveOrder` fornece a lista efêmera de IDs, o contêiner
e as propriedades de alça e item. O adaptador reconcilia a lista confirmada
pelas fontes de dados do domínio. Séries devolvem os volumes pelo IPC e atualizam
o acervo. Manuscrito reconcilia os IDs após a confirmação de `reorder_chapters`
e relê os IDs em caso de falha. O quadro reconcilia a resposta do IPC de estágio.

A alça ativa a partir de 6 px ou Espaço. Setas alteram posição ou destino. Enter ou
Espaço confirma. Escape, captura perdida, cancelamento do ponteiro, perda de foco
da janela e redimensionamento cancelam sem escrita. A geometria dos encaixes
durante o gesto é relativa à coleção e acompanha autoscroll. A ordem confirmada
permanece na fonte de dados até o sucesso. A aplicação devolve o foco à alça ou
ao acervo quando o item deixa a visão. O controle de lista e grade desloca vizinhos
em 120 ms e aplica a posição imediatamente em movimento reduzido. No quadro e entre
coleções, destaca-se o destino e o item muda de contêiner após confirmar.

### Consumo pelas próximas fases

| Superfície | Exemplo de C02 e responsabilidade do adaptador |
|---|---|
| Categorias | `order` com coleção igual ao ID da ficha e âncora igual ao ID da categoria vizinha. Revalidar modelo protegido e escopo antes de gravar a sequência. |
| Campos | `move` entre categorias da ficha, com âncora nula para categoria vazia. Confirmar mudança e ordem em uma operação atômica se houver posição explícita. |
| Galeria | `order` por ID de imagem na ficha. A imagem principal pertence a estado separado. Drop de arquivo passa pelo fluxo de ativos. |
| Cronologia | `order` dentro da visão manual. Uma visão ordenada por data não permite editar a ordem manual de maneira ambígua. Alterar período exige uma intenção específica do domínio. |
| Atlas e capa | Camadas usam IDs para ordenação. Marcadores no espaço e transformação de elementos usam coordenadas do domínio. |
| Tramas nomeadas | Coleções representam tramas. Cada ID identifica o vínculo trama–capítulo na coleção. C08 decide mover, incluir ou desvincular e valida a revisão da ordem. Estágio editorial permanece uma operação independente. |

## C01 aplicado

- `body[data-drag-active="true"]` e `[data-drag-active="true"]` na coleção indicam gesto ativo.
- `[data-drag-id][data-dragging="true"]` identifica o contêiner externo. Apenas ele recebe deslocamento de ordem.
- `[data-motion="card"]` marca a superfície interna de `BookCard`, `CollectionCard`,
  `ChapterCard`, `EditorSidebarItem` e `ChapterPlotCard`. `[data-motion="handle"]`
  marca o botão da alça, inclusive nos volumes.
- `[data-drop-active="true"]` identifica âncora, cartão de destino, segmento e link de
  menu do caminho ou estágio. `[data-drop-ready="true"]` indica destinos disponíveis no caminho e no quadro.
- Seletor de alça por item `[data-drag-handle]`. Nenhum estilo ou token reservado à fase 11 foi editado.

## Decisão e evidência visual

Impeccable em modo Operate. Comparação de manuscrito, Biblioteca, quadro e lateral
com Farol, Travessia e Retorno. Preservar a disposição editorial e os menus aprovados.
A primeira ação é segurar a alça. A projeção, o destino marcado ou a mensagem de
bloqueio explicam o encaixe antes de confirmar. Em janela estreita ou perto da
borda, a rolagem continua levando ao destino. Nenhuma superfície nova.

A prova temporária isolada de `@dnd-kit/react@0.5.4` usou React 19, Vite 8, script
externo e a CSP do aplicativo. Chromium a 400 e 1200 px deslocou o vizinho ao entrar
na metade próxima em lista e grade. O contador permaneceu em zero, Escape restaurou
a ordem e nenhum pacote foi acrescentado ao projeto. Essa configuração de colisão
não satisfez a travessia por metade. A prova isolada não cobriu toda a API da
biblioteca, WebView2 ou troca entre séries. Pointer Events aplicam a travessia
com a semântica dos destinos existentes.

A revisão Impeccable em claro a 1440 × 900 e escuro a 800 × 600 encontrou alças
visíveis e títulos inteiros nas telas capturadas. O refinamento trocou a opacidade
pela borda de realce para conservar a leitura, destacou estágios disponíveis e
manteve a grade montada na releitura após falha. O detector de código retornou zero
achados na inspeção. O detector por URL encontrou bloqueio no sandbox do Chromium.
O teste de movimento reduzido usa geometria e animações computadas. A inspeção
visual não mede conformidade global de contraste nem desempenho em WebView2.

## Reservas para a rodada 2

- Codex coordena `/codex`, `/codex/timeline`, rotas futuras e retorno ao livro.
  A fase 13 deve inventariar links antigos antes de adicionar o filtro Todos,
  preservando `bookId`, `universeId` e a resolução exclusiva de contexto C03.
- Codex coordena registro em `src-tauri/src/lib.rs`, tipos, wrappers IPC e dependências.
  Antigravity fornece entradas, saídas, consumidores e testes de C05/C09.
- Base termina em `20261224020000_create_worldbuilding_links_goals_timeline.sql`.
  Reservar nomes e prefixos livres entre tipos/escopo e ativos/capas antes do
  primeiro SQL. Integrar dados comuns de 13 antes de 19.
- Codex coordena manifesto de originais e receitas C05/C09 no `.mbwbackup`.
  Verificar restauração legada, referências compartilhadas, integridade, interrupção
  e backup de emergência com bases sintéticas. Miniaturas derivadas podem ser regeneradas.
