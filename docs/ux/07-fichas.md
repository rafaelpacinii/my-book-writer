# Fase 7 · Fichas e construção de mundo

[Plano compartilhado](README.md) · Responsável proposto Antigravity · Revisão de integração Codex · Branch sugerida `feature/ux-07-fichas`

**Estado — pesquisa e proposta.** A aprovação de grade e lista vale para o catálogo. A direção interna de 27/10 em [frontend-design](../frontend-design.md) continua vigente até a escolha de uma alternativa. Conservar integralmente a capacidade de criar, ler, editar, relacionar, organizar e recuperar o conteúdo. Sem migração, nova dependência, IA, telemetria ou serviço remoto.

## 1. O que o escritor precisa resolver

| Situação | Pergunta do escritor | Sucesso observável |
| --- | --- | --- |
| Consulta durante a escrita | Qual era o nome de nascimento de Ayla? | Localizar o valor sem passar por upload, estrutura ou formulário de identidade |
| Construção | Como criar uma categoria de magia e ligar uma cidade? | Encontrar edição, adicionar campo, vincular, salvar, reabrir e seguir o vínculo |
| Continuidade | Onde ela aparece como POV e quem estava na cidade? | Distinguir um vínculo entre fichas, uma participação em evento e uma aparição no capítulo |
| Referência visual | Qual é a imagem principal e o que diz sua legenda? | Ver a imagem inteira, trocar a principal e conferir o catálogo |
| Retorno | Que trecho eu estava editando? | Voltar ao contexto correto com segurança para alterações pendentes |

## 2. Diagnóstico reproduzível

Medição de 24/12/2026 em Chromium Linux, build local da Fase 4, menu compacto, navegador de fichas fechado, zoom padrão e movimento reduzido. Nova personagem fictícia Ayla no universo Aurora. Segunda leitura com uma imagem de teste. Coordenadas em pixels CSS a partir do topo da janela, com rolagem local zerada. O início do campo é o contêiner da linha, antes do controle.

| Janela | Imagens | Início da identidade | Abas | Primeiro campo | Altura total rolável do painel |
| --- | ---: | ---: | ---: | ---: | ---: |
| 800 × 600 | 0 | 551 | 1.430 | 1.550 | 2.107 |
| 800 × 600 | 1 | 967 | 1.846 | 1.966 | 2.523 |
| 1440 × 900 | 0 | 597 | 345 | 465 | 1.271 |
| 1440 × 900 | 1 | 916 | 345 | 465 | 1.590 |
| 1920 × 1080 | 0 | 597 | 345 | 465 | 1.271 |
| 1920 × 1080 | 1 | 916 | 345 | 465 | 1.590 |

**Conclusão principal.** Só adicionar a primeira imagem deslocou o primeiro campo em 416 px na janela pequena. Em 1440 × 900 com imagem, a identidade começa abaixo da janela. A solução precisa mudar a ordem e o espaço ocupado por tarefa. Diminuir margens teria alcance limitado.

Para reproduzir, seguir a abertura de ficha de [codexSheet.spec.ts](../../src/tests/e2e/codexSheet.spec.ts) com `seedUniverses`. Esperar o primeiro campo, imagens e `document.fonts.ready`. Medir com `getBoundingClientRect().top` em `[aria-label="Identidade da ficha"]`, `[aria-label="Categorias da ficha"]` e `[data-codex-field]`. Ler `scrollHeight` em `[data-codex-detail]`. Anexar `public/icon-192.png` pelo seletor de imagens e repetir. Se o DOM mudar, identificar os destinos equivalentes e medir também o primeiro **valor legível**. As capturas da pesquisa ficam localmente em `docs/testes/audit7/`. As medições são da implementação atual, sem testes de usabilidade com escritores ou validação em WebView2.

### Causas e prioridades

| Prioridade | Evidência em código | Efeito e resposta proposta |
| --- | --- | --- |
| Alta | [SheetContent](../../src/components/codex/sheet/SheetContent.tsx) e [CSS do painel](../../src/components/codex/codexWorkspace.module.css) empilham a coluna inteira antes dos campos até 800 px úteis | Mudar a composição estreita. Identificação breve, navegação da ficha e conteúdo vêm primeiro |
| Alta | [Galeria](../../src/components/codex/sheet/Gallery.tsx) mantém área vazia e todas as miniaturas em quatro colunas | Mostrar miniatura principal ou inicial e contador. Abrir acervo completo em painel local de altura limitada |
| Alta | [Identidade](../../src/components/codex/sheet/IdentityForm.tsx) e [campos](../../src/components/codex/sheet/SheetFields.tsx) têm gravações independentes | Exibir o que está pendente mesmo se o formulário estiver recolhido. Manter duas ações explícitas |
| Alta | [useEntityAppearances](../../src/hooks/useEntityAppearances.ts) converte falha em lista vazia | Antes de afirmar que não há aparições, distinguir carregamento, falha e ausência. Prever nova tentativa e ignorar resposta atrasada de outra entidade |
| Média | [FieldRow](../../src/components/codex/sheet/FieldRow.tsx) repete o tipo técnico e o menu antes de cada valor | Na consulta, dar precedência ao rótulo do autor e ao valor. Na edição, preservar tipo e menu |
| Média | [CategoryTabs](../../src/components/codex/sheet/CategoryTabs.tsx) coloca todas as categorias na faixa, até 64 | Preservar acesso por setas, revelar seleção e oferecer índice para salto. Verificar nomes longos antes de definir o limite |
| Média | [Cronologia](../../src/components/codex/timeline/Main.tsx) apresenta uma sequência de cartões com comandos em cada evento | Dar precedência à era, título, participantes e ordem. Reduzir a repetição de comandos sem perder acesso |

As medidas comprovam o deslocamento. A facilidade de localização, o peso visual e a descoberta dos comandos são hipóteses para a comparação.

## 3. Pesquisa aplicada

Fontes primárias consultadas em 24/12/2026. As interfaces abaixo oferecem padrões de interação. Manter a linguagem visual do My Book Writer.

| Referência e comportamento observado | Aplicação no projeto | Limite |
| --- | --- | --- |
| [World Anvil · Anatomy of an Article](https://www.worldanvil.com/learn/article-guides/anatomy-article) distribui o artigo entre corpo principal e lateral | Deixar o conteúdo definido pelo autor ocupar o corpo. Usar a margem para consulta complementar | A lateral deve ceder espaço ao texto quando a janela encolher |
| [Novelcrafter · Anatomy of a Codex Entry](https://www.novelcrafter.com/help/docs/codex/anatomy-codex-entry) reúne imagem, tags, detalhes e sinais de ocorrência | Aproximar resumo e acesso a aparições. Mostrar o papel no capítulo e o livro de origem | Aqui as aparições são vínculos explícitos. Manter múltiplas imagens e evitar contagem inferida por nome |
| [Novelcrafter · Codex Relations](https://www.novelcrafter.com/help/docs/codex/codex-relations) diferencia formas de relação entre entradas | Apresentar relações com o rótulo criado pelo autor, por exemplo “Cidade natal” | Não deduzir relações inversas, hierarquias ou parentesco a partir de um link |
| [Scrivener · Inspector](https://www.literatureandlatte.com/blog/get-to-know-the-scrivener-inspector) reúne ferramentas como notas, metadados e versões em área auxiliar | Acesso sob demanda a referências e imagem completa, preservando o trabalho central | Evitar duas laterais locais abertas se o corpo ficar estreito |
| [Aeon Timeline · Relationship View](https://help.aeontimeline.com/article/36-relationship-view) cruza eventos e entidades e distingue papéis | Mostrar participantes no próprio evento e permitir abrir a ficha | É uma referência de iPad. Uma matriz adicional ou grafo não faz parte desta entrega |
| [W3C · Abas](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) e [alternativas ao arrastar](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) | Setas, foco, seleção e painel associados. Fornecer botões de movimento utilizáveis por clique e teclado | Impedir que a troca de foco dispare gravação ou descarte |

## 4. Alternativas para apresentar ao usuário

Comparar com o mesmo conteúdo preenchido e vazio. Estes esquemas indicam ordem de leitura. A barra superior e o menu global foram omitidos de ambos porque continuam iguais.

### A · Dossiê com resumo e referências laterais — recomendada

Em janela larga, colocar identidade compacta acima das categorias e o conteúdo da categoria à esquerda. Reservar uma faixa menor à direita para referências. A pessoa que abre uma ficha preenchida pode consultar o texto diretamente. Na criação, priorizar preencher o primeiro campo e manter uma ação explícita para editar identidade.

```text
← Voltar ao Códice                                        Ver fichas
[foto]  Ayla de Aurora                       Editar identidade    ⋯
        Guardiã · Em viagem      [coragem] [magia]
        Procura a rota perdida entre os dois portos.     Ler resumo

Dados gerais   Aparência   Psicologia   Relações   Todas as categorias
─────────────────────────────────────    ─────────────────────────────
Dados gerais            Editar campos    Galeria · 3 imagens       Ver
Nome de nascimento      Idade            [principal]  [2]  [3]
Ayla Vilar              31               Manuscrito · 2 aparições
                                         Atlas · A travessia      POV
Biografia                                Atlas · A neblina   Aparição
A primeira carta chegou no inverno…      Vínculos
                                         Cidade natal · Porto Norte
```

- Usar o nome como único H1. Retrato discreto, resumo expandível e tags com acesso ao conjunto completo. Sem foto, usar a mesma identidade tipográfica do catálogo e “Adicionar imagens”. Evitar um bloco vazio do tamanho de uma foto.
- Primeira hipótese para largura útil a partir de 1.040 px com pelo menos 600 px de corpo disponível. Referências entre 260 e 300 px, intervalo de 24 px. Duas colunas somente em pares de campos curtos. Texto longo, documento e vínculos podem ocupar a linha. Limitar a medida do parágrafo e aproveitar a largura restante para consulta.
- Entre 760 e 1.039 px úteis, manter corpo único. Acesso a Galeria, Aparições e Vínculos em uma linha textual com contagens conhecidas. Abrir uma seção por vez no fluxo ou em painel local com retorno. Se “Ver fichas” reduzir a largura, recalcular pelo contêiner.
- Abaixo de 760 px úteis, preservar nome, linha de contexto, resumo breve, atalhos e primeira categoria. Mostrar categoria selecionada e acesso a todas, com abas que revelem o item focado. Abaixo de 480 px, permitir quebra dos comandos. Manter a ordem de teclado equivalente à leitura e um único conjunto de formulários no DOM.
- Em 800 × 600, testar este primeiro recorte com o menu compacto e o navegador de fichas fechado.

```text
← Voltar ao Códice                             Ver fichas
[A] Ayla de Aurora                      Editar identidade
    Guardiã · Em viagem
    Procura a rota perdida…                   Ler resumo
Galeria (3)       Aparições (2)       Vínculos (1)
Dados gerais      Aparência           Todas as categorias
Nome de nascimento                     Editar campos
Ayla Vilar
```

**Risco** — criar um passo extra para editar. Disponibilizar “Editar campos” junto à categoria, manter o editor ativo ao trocar de categoria e medir o tempo para corrigir um valor. Em categoria vazia, oferecer diretamente “Novo campo”. Abrir e fechar a edição sem gravar deve preservar o rascunho ou pedir descarte explícito.

### B · Ficha de preenchimento contínuo

```text
← Voltar ao Códice                                     Ver fichas
[foto]  Ayla de Aurora · Guardiã        Identidade      Galeria (3)
        Dados gerais   Aparência   Relações   Todas as categorias
Nome de nascimento              Idade                Salvar campos
[ Ayla Vilar             ]      [ 31         ]
Biografia                                            Ações do campo
[ A primeira carta chegou no inverno…                         ]
Aparições (2)        Vínculos (1)         Opções da ficha
```

Manter os controles de valores imediatamente editáveis, com rótulos compactos, áreas longas de altura adaptável e menus de estrutura secundários. Identidade abre no próprio topo. Referências abrem por atalhos persistentes, inclusive em telas pequenas. Usar a mesma lógica de largura e segurança de A. Favorece o cadastro em sequência. O custo é ler texto dentro de controles e ter menos referências simultâneas.

**Como decidir** — comparar localizar uma informação, corrigir três campos em sequência, abrir uma imagem e seguir uma aparição. Para cada tarefa registrar tempo, ações, rolagens, erros e preferência com os mesmos dados. A é a hipótese preferida para alternância entre leitura e escrita. Se preencher for o uso dominante e B for substancialmente mais rápida, apresentar essa diferença ao usuário. Escolher uma composição para o produto. A escolha de grade/lista na Fase 4 não implica manter duas fichas inteiras.

## 5. Mapa de paridade obrigatório

Conferir cada linha em ambas as alternativas antes de escolher. Na entrega, anexar o nome do teste ou a evidência manual correspondente. Um destino oculto sem caminho de teclado continua pendente.

| Função hoje | Destino e comportamento a conservar | Prova mínima |
| --- | --- | --- |
| Personagem, lugar, conceito, criação por modelo e contexto | Catálogo atual e mesma URL da entidade. Usar rótulos reais do modelo em vez de supor campos de personagem | Criar os três tipos, livro avulso e universo. Abrir link direto e recarregar |
| Busca, tipo, lista/grade e “Ver fichas” | Manter retorno e navegador sob demanda. Ao trocar de entidade, voltar ao topo. Ao fechar a lista, manter formulário e posição | Buscar, abrir, alternar lista, cancelar saída, voltar e usar histórico |
| Nome, papel, status, título/arquétipo, resumo e tags | Resumo de leitura e formulário de identidade com sugestões e validações atuais. Editar só identidade continua possível | Alterar seis valores, salvar identidade, reabrir. Simular rejeição preservando entradas |
| Galeria, upload múltiplo, seleção, legenda e principal | Atalho sempre disponível. Exibir imagem completa sem recorte no detalhe, miniaturas selecionáveis, estado de principal, salvar legenda, definir principal, remover com confirmação, repetir carregamento | 0, 1, 2 e 64 imagens. Trocar principal, conferir catálogo, cancelar e confirmar remoção. PNG/JPEG/WebP e limites atuais de 10 MB e 8192 px |
| Categorias | Abas e índice com nome completo, criar, renomear, mover nas duas direções e excluir com confirmação. Preservar limite de 64 e ordem | 0, 1, 12 e 64. Setas, Home, End, foco após mover/excluir, última categoria acessível |
| Campos e sua estrutura | Novo campo, editar rótulo, tipo e categoria, mover acima/abaixo, excluir e confirmar. Aviso explícito sobre perda de valor ao trocar tipo | Testar cancelamento e confirmação, trocar categoria, ordem e limite de 256 campos no total |
| Texto curto e longo | Valor legível, quebra e parágrafos preservados. Campo curto mantém validação. Texto longo usa corpo inteiro | Valor extenso, acentos, quebras e caracteres sem espaços |
| Escala e tags | Faixa e número sincronizados de 0 a 100. Tags editáveis, valores completos acessíveis | Testar zero, extremos, teclado, lista longa e limite de tags |
| Referência entre fichas | Campo original mantém adicionar, remover, seguir link, erro e nova tentativa. Índice de consulta deriva do mesmo valor e preserva o nome do campo | Mesmo escopo, vários alvos, destino indisponível, cancelar saída com rascunho. Não gerar vínculo inverso silencioso |
| Documento narrativo | Manter ação no campo. Para campo novo, explicar que precisa salvar antes de abrir. Editor, versões, comparação e restauração na [Fase 8](08-escrita.md) | Salvar, abrir, voltar à ficha correta e conferir conteúdo |
| Salvar, descartar e modelos | Ações nomeadas por domínio. “Salvar como modelo” respeita condições atuais e copia estrutura. “Descartar alterações nos campos” só restaura esse conjunto | Gerar modelo e criar ficha sem valores pessoais, imagens ou vínculos. Descartar campos com identidade ainda pendente |
| Aparições no manuscrito | Atalho com livro, capítulo e papel POV, Local ou Aparição. Cada item abre o destino com os dois IDs | Mesmo nome de capítulo em dois livros, lista vazia, erro e recuperação |
| Arquivado, falta de acesso e falha | Consulta preservada com status legível. Impedir gravações no acervo arquivado e manter ações de leitura permitidas | Testar edição indisponível, imagens e documentos em consulta, falha parcial e repetir |
| Linha do tempo | Contexto, retorno, criar, editar, excluir, mover para cima/baixo, era livre, título, descrição, entidades e links | Ordenar eventos com eras não numéricas, reabrir, preservar eventual `chapter_id` já associado e conferir bloqueios de arquivo |

## 6. Decisões técnicas e ordem de entrega

1. **7.0 · Prova visual**. Usar dados de teste locais. Comparar atual, A e B. Confirmar a decisão do usuário e registrar o escopo em [frontend-design](../frontend-design.md). Não atualizar referências de regressão nesta etapa.
2. **7.1 · Composição e navegação**. Em `src/components/codex/sheet/`, separar resumo e referências de `SheetContent`. Aplicar regras no contêiner do dossiê. Reservar com o coordenador apenas os seletores da ficha em `codexWorkspace.module.css`. Conservar `CodexWorkspace`, `SheetEditingProvider`, chaves por entidade, URL e o mesmo ciclo de vida dos hooks.
3. **7.2 · Identidade e imagens**. Reutilizar `IdentityForm`, `Gallery`, `GalleryActions`, `useCodexIdentity` e `useCodexGallery`. Expor o estado de cada edição no resumo. Não montar duas instâncias para alternar larguras. No painel de imagem, Escape fecha primeiro a confirmação ativa e depois a galeria, devolvendo foco. Verificar legenda não salva ao trocar de imagem e definir proteção antes de introduzir recolhimento.
4. **7.3 · Categorias e campos**. Reusar `SheetFields`, `useCodexStructure`, `CategoryTabs`, controles dos seis tipos e diálogos. Se A for escolhida, produzir leitura e edição a partir do mesmo rascunho tipado. O índice apenas seleciona a aba existente. Preservar os IDs ARIA e evitar dois elementos selecionados para o mesmo painel.
5. **7.4 · Relações**. Usar `ReferenceField` e `EntityAppearancesCard`. Separar referências preenchidas pelo autor das ligações de capítulo. Evitar uma requisição por linha para formar um resumo. Se o alvo não puder ser resolvido, manter indicação e permitir recuperação. Em `useEntityAppearances`, testar resposta atrasada, escopo trocado, falha e nova tentativa antes de publicar contagem.
6. **7.5 · Cronologia**. Em `src/components/codex/timeline/`, compor o cabeçalho local com retorno, contexto e Novo evento. Distribuir era em coluna curta e texto em coluna flexível. Em painel estreito, era acima do título. Conservar ordem manual de `useUniverseTimeline`, descrição multilinha, participantes e ações do evento. Manter a ligação com [Livro](06-livro.md). Evitar interpretar datas ficcionais como calendário real.
7. **7.6 · Integração**. Verificar a ida para capítulo, documento e consulta rápida com o responsável da Fase 8. Conferir [ficha e galeria](../codex-sheet.md), [campos](../codex-tabs.md) e [hub](../codex-hub.md) contra o código. Atualizar descrições antigas quando a mudança for aprovada.

### Segurança de edição

- O texto “Salvar identidade” confirma somente identidade. “Salvar campos” confirma somente a estrutura e os seus valores. Galeria, legenda, cronologia e documento mantêm seus ciclos próprios. Uma gravação não pode limpar o indicador de outra.
- Se houver duas áreas alteradas, mostrar os dois destinos das pendências e permitir retomar cada um. Com identidade e campos alterados, salvar um, abrir outra ficha, cancelar e conferir o outro. Repetir com falha, descarte explícito e botão Voltar.
- Preservar os bloqueios ao mudar contexto, rota, entidade e fechar. Abrir o navegador, redimensionar ou trocar a aba interna não pode destruir o rascunho. Guardar seleção e rolagem de retorno por contexto e entidade durante a sessão. Conferir navegação direta sem histórico.
- Rótulos de ação e estado precisam ser legíveis sem depender de ícone, cor ou hover. Qualquer painel modal captura foco e o devolve ao acionador. Para painel não modal, permitir retornar ao texto. Se o acionador foi excluído, focar o vizinho lógico.

## 7. Aceite e regressões

- [ ] Em 800 × 600, cenário Ayla com zero e uma imagem, nome, acesso à galeria, categoria ativa e primeiro valor ou controle visíveis por inteiro sem rolar. Usar `toBeInViewport({ ratio: 1 })` e checar sobreposição. O deslocamento do primeiro valor entre 0 e 1 imagem deve ser de no máximo uma linha do resumo. Em categoria vazia, medir a ação de criação.
- [ ] Em 1440 × 900 e 1920 × 1080, leitura confortável, espaço auxiliar útil e acesso direto à identidade. Sem rolagem horizontal da página. Em 440 px, todos os comandos alcançáveis. Repetir com navegador de fichas aberto e fechado.
- [ ] Comparar personagem com biografia e escala, lugar com imagem panorâmica e três relações, conceito sem imagem com documento e categoria longa. Exercitar 64 categorias, 256 campos e 64 imagens com dados sintéticos. Conferir a última ação, tempo de abertura e foco. Nunca usar dados privados.
- [ ] Cumprir a matriz de paridade nos dois temas. Criar testes de layout e estados independentes, sugeridos `codexDossierLayout.spec.ts` e `codexTimelineLayout.spec.ts`. Reservar imagens da ficha com o responsável. Verificar erros sem sobrescrever referências automaticamente.
- [ ] Executar a verificação comum do [índice](README.md) e as suítes abaixo. Evidência de navegador não comprova persistência SQLite. Verificar ativos, salvamento e reabertura em Tauri com perfil descartável antes da aceitação desktop.

```bash
npx playwright test codex.spec codexCatalog codexSheet codexStructure panelWorkspaces phases34Worldbuilding adaptiveCatalog
```
