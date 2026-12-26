# Fase 20 · Revisão, histórico e consulta rápida

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 4 e integração na 6 |
| Branch proposta | `feature/editor-20-panels` |
| Requisitos | R08, R04, R02, R01 |
| Depende de | C01, C03, C04 e galeria integrada. Consumir C06, C07 e C08 quando disponíveis |
| Reserva e pontos de entrada | `EditorWorkspace`, `review/ReviewDrawer`, `versions/VersionDrawer`, `EditorQuickPeekPanel`, `QuickPeek*`, `useQuickPeekCodex` e `useCodexSelection`. Manter a barra A |
| Impeccable | `shape` → `extract`, `layout`, `adapt`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Abrir qualquer painel e reconhecer imediatamente cabeçalho, ações, lista, fechamento e retorno. Consultar uma informação no meio da escrita e continuar exatamente no trecho selecionado.

## Lotes

**20.1 · Comparação e componente comum.** Capturar os três painéis no mesmo capítulo. Extrair um contêiner compartilhado com título, ícone, quantidade contextual, ações, botão fechar, região rolável, aviso de erro e rodapé opcional. Usar a hierarquia aprovada de Revisão e Histórico como referência. Igualar alinhamento, divisórias, densidade, formulários e estados de foco. Reutilizar as decisões da barra A, incluindo o Códice em modo foco.

**20.2 · Largura e foco.** Medir a área do editor após menu e lateral de capítulos. Adotar painel único com largura entre 320 e 384 px, limitado à janela. Acoplar quando restar ao menos 560 px para escrever após descontar o painel. Caso contrário sobrepor, tornar inerte a superfície encoberta e oferecer fechamento evidente. Preservar o mesmo nó editável durante redimensionamento. Nunca deixar dois painéis concorrentes ativos.

**20.3 · Navegação e retorno.** Manter uma única referência de origem para a cadeia de painéis. Escape fecha primeiro diálogo interno, depois detalhe, limpa busca e fecha painel. Sem seleção anterior devolver foco ao disparador ou Mais. Com seleção válida restaurar direção, offsets e trecho visível. Revisão com ação explícita de mostrar trecho usa sua âncora própria. Invalidar memória ao trocar de capítulo ou revisão incompatível. Busca e edição de comentário não disparam atalhos do manuscrito.

**20.4 · Consulta do mundo.** Todos, filtros por tipo, busca, favoritos, recentes, retrato, identidade, resumo, campos preenchidos, relações, localização no tempo e vínculos com capítulo. Ao selecionar ficha, preservar resultado anterior e permitir voltar à ficha completa com retorno seguro. Separar aparição confirmada de menção sugerida. Revalidar metadados no vínculo para preservar estágio, ato, POV e local. Respeitar arquivo e erros de rede inexistente, arquivo local ausente ou gravação rejeitada.

**20.5 · Revisão e versões.** Preservar seleção, comentários, filtros, ações, versões manuais e automáticas, comparação, recuperação de rascunho e confirmação de restauração. Usar nomes e consequências legíveis. Impedir que troca de painel descarte comentário ou anotação pendente. Na rodada 6, repetir a consulta com progressão, evento e trama reais.

## Aceite

- [ ] Mesma geometria dos três painéis nas mesmas condições, inclusive com erro e lista longa. Ações internas não ficam atrás de sobreposição.
- [ ] Selecionar trecho acentuado repetido no parágrafo 43, alternar painéis, redimensionar e digitar. Apenas a ocorrência correta muda e desfazer funciona.
- [ ] Repetir por botão direto, Mais e modo foco, contínuo e paginado. Falha de salvar não permite abandonar o rascunho sem aviso.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `editorPanels.spec.ts` com comparação de dimensões, Escape em camadas, seleção reversa, busca e adaptação à lateral expandida.
- **Entregar:** C10, capturas comparáveis de estados equivalentes e matriz para 21 e 22 com foco, revisão, salvamento e origem.

```bash
npx playwright test editorChrome editorCodexReturn review reviewConcurrency versionHistory phases34Worldbuilding --project chromium --project firefox
```
