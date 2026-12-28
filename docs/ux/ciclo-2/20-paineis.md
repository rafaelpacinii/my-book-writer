# Fase 20 · Capítulos, Revisão e Histórico no editor

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 4 e integração na 6 |
| Branch proposta | `feature/editor-20-panels` |
| Requisitos | R08, R04, R02, R01 |
| Depende de | C01, C03 v3, C10 de 13B, C04 e galeria integrada. Consumir C06, C07 e C08 quando disponíveis |
| Reserva e pontos de entrada | `EditorWorkspace`, `review/ReviewDrawer`, `versions/VersionDrawer`, `EditorQuickPeekPanel`, `QuickPeek*`, `useQuickPeekCodex` e `useCodexSelection`. Incluir EditorSidebar e adaptar a barra A |
| Impeccable | `shape` → `extract`, `layout`, `adapt`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Manter uma ficha aberta à esquerda enquanto navega entre capítulos, revisa uma passagem ou compara versões à direita. Continuar escrevendo no mesmo trecho.

## Lotes

**20.1 · Avaliar as entradas.** Comparar a barra atual, o menu Mais, os comandos contextuais e os atalhos com a infraestrutura de [13B](13b-codice-contextual.md). A proposta preferida agrupa as três vistas em abas no cabeçalho direito. Comparar com um seletor compacto no mesmo cabeçalho quando os nomes não couberem. Preservar o lado escolhido para Capítulos nas duas propostas. Validar com títulos longos, zoom e contagens. Documentar o resultado antes de consolidar a composição.

| Ação | Comportamento proposto à direita |
|---|---|
| Abrir um livro no editor | Mostrar Capítulos por padrão quando houver espaço. Ao recolher, manter comando para reabrir a última vista |
| Selecionar Capítulos | Recuperar lista, rolagem e capítulo ativo. Preservar criar, excluir, reordenar, teclado e autoscroll |
| Acionar Revisão pela barra, Mais ou atalho | Abrir o contêiner se recolhido e selecionar Revisão. Mostrar pendências e filtros. “Comentar seleção” abre o formulário ancorado no trecho |
| Acionar Histórico pela barra, Mais ou atalho | Selecionar Histórico no mesmo espaço. Mostrar versões e permitir criar, comparar e restaurar com confirmação. Comparação ampliada volta à versão escolhida |
| Alternar abas | Trocar apenas o conteúdo direito. Preservar largura, foco lógico, estado de cada vista e Códice aberto se couber |
| Voltar a Capítulos ou recolher | Selecionar a aba Capítulos em uma ação. O botão de recolher fecha a lateral inteira e mantém a vista para a reabertura |

**20.2 · Estrutura compartilhada.** Reutilizar o [C10](contratos.md) de 13B. Cabeçalho estável, controles de vista, ação de recolher e conteúdo rolável próprio. Não abrir gavetas extras de Revisão ou Histórico. No modo de abas, usar tablist, tab e tabpanel com seleção identificada. Setas, Home e End percorrem as abas, Enter ou Espaço ativa e Tab entra no conteúdo. Em largura insuficiente, oferecer seletor com o nome da vista atual e opções completas. Ações do editor e abas comandam o mesmo estado. Repetir o comando externo da vista ativa permite recolher. Selecionar a aba já ativa mantém o conteúdo.

**20.3 · Navegação e retorno.** Escape fecha primeiro o diálogo interno e depois o detalhe. Na consulta esquerda, limpar a busca antes de recolher. À direita, recolher apenas essa lateral quando não houver camada interna ou edição desprotegida. Com seleção válida restaurar direção, offsets e trecho visível. Sem seleção, retornar ao disparador ou seu equivalente visível. “Mostrar trecho” usa a âncora do comentário. Invalidar memória ao trocar de capítulo ou revisão incompatível. Não disparar atalhos de edição enquanto se preenche uma busca ou comentário.

**20.4 · Consulta do mundo.** Todos, filtros por tipo, busca, favoritos, recentes, retrato, identidade, resumo, campos preenchidos, relações, localização no tempo e vínculos com capítulo. Ao selecionar ficha, preservar resultado anterior e permitir voltar à ficha completa com retorno seguro. Separar aparição confirmada de menção sugerida. Revalidar metadados no vínculo para preservar estágio, ato, POV e local. Respeitar arquivo e erros de rede inexistente, arquivo local ausente ou gravação rejeitada.

**20.5 · Revisão e versões.** Preservar seleção, comentários, filtros, ações, versões manuais e automáticas, comparação, recuperação de rascunho e confirmação de restauração. Usar nomes e consequências legíveis. Preservar comentário e anotação de versão por capítulo durante a troca de aba. Se uma troca de capítulo, restauração ou saída ameaçar um rascunho, permitir salvar, descartar explicitamente ou cancelar. Em falha, manter a edição e o capítulo anterior. Após restauração, revalidar seleção e vínculos. Na rodada 6, repetir a consulta com progressão, evento e trama reais.

## Aceite

- [ ] A mesma lateral direita hospeda as três vistas sem saltos de largura. Códice permanece à esquerda. Verificar erro, lista longa, redimensionamento e apenas uma sobreposição ativa.
- [ ] Abrir comentário pela seleção, alternar para Histórico, iniciar uma anotação, consultar Capítulos e voltar às duas edições. Conferir rascunhos e âncoras após cancelar uma troca de capítulo.
- [ ] Selecionar trecho acentuado repetido no parágrafo 43, alternar painéis, redimensionar e digitar. Apenas a ocorrência correta muda e desfazer funciona.
- [ ] Repetir por botão direto, Mais e teclado nos modos contínuo e paginado. Em modo foco testar acesso ao Códice e retorno ao arranjo anterior. Falha de salvar não permite abandonar o rascunho sem aviso.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `editorPanels.spec.ts` com comparação de dimensões, Escape em camadas, seleção reversa, busca e adaptação à lateral expandida.
- **Entregar:** C10, capturas comparáveis de estados equivalentes e matriz para 21 e 22 com foco, revisão, salvamento e origem.

```bash
npx playwright test editorChrome editorCodexReturn review reviewConcurrency versionHistory phases34Worldbuilding --project chromium --project firefox
```
