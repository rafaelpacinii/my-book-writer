# Fase 6 · Livro, capítulos e trama

[Plano e critérios comuns](README.md) · Codex · Branch sugerida `feature/ux-06-livro` · Rota `/books/view`

**Objetivo** — localizar o próximo capítulo, reorganizar o manuscrito e consultar o planejamento mantendo a identidade da obra e a diferença entre ordem editorial e estágio da trama.

## Escopo e fronteiras

Reservar [books/detail](../../src/components/books/detail/), `useBookDetail`, `useChapterDragDrop` e, quando necessário, `src/hooks/useBookPlotBoard.ts`. Ler [Main](../../src/components/books/detail/Main.tsx) e [ações do livro](../../src/components/books/detail/BookDetailActions.tsx). A página recebe `bookId` ou o alias legado `id`. Preservar ambos. Registrar contrato de saída para cronologia na [Fase 7](07-fichas.md), editor na [8](08-escrita.md) e preparação na [9](09-preparacao.md).

## Implementação por lotes

1. **6.1 · Identidade e comandos**. Identificar título, autoria, formato e fonte já disponíveis. Comparar um cabeçalho local compacto com uma composição que aproxima a capa dos metadados. Manter o comando de capítulos próximo do conteúdo. Conferir acesso a Linha do Tempo, páginas iniciais, configurações e exportação em duas larguras. Qualquer agrupamento em menu deve ter rótulo e retorno de foco.
2. **6.2 · Manuscrito**. Reusar a hierarquia título, quantidade e seletor da Fase 4, com os rótulos corretos para capítulos e quadro. Preservar criação, tipo, capítulos especiais, numeração, identificação de revisão, entrada no editor, renomeação e exclusão confirmada. Manter título e estado acessíveis quando houver truncamento.
3. **6.3 · Ordem**. Exibir alvo de soltar, posição e indicação de sucesso ou falha. Conservar comandos Mover para cima/baixo, limites da primeira e última posição e foco no item movido. Recarregar a ordem confirmada em falha. Evitar anunciar sucesso antes da persistência.
4. **6.4 · Quadro**. Manter colunas e contagens de `PLOT_STATUS_ORDER`, status padrão atual, mudança rápida e edição de ato/parte, sinopse, POV, local e entidades relacionadas. Em espaço amplo, comparar colunas lado a lado. Com pouco espaço, reduzir colunas e manter títulos e contagem junto ao grupo. Status e ordem do manuscrito são dimensões independentes.
5. **6.5 · Continuidade**. Alternar capítulos/quadro e abrir editor ou cronologia. Voltar ao livro correto, preservar a vista e recuperar o item por ID quando ainda existir. Se removido, focar o vizinho ou a criação. Compartilhar esse contrato com as próximas fases antes de alterar rotas.

## Aceite

- [ ] Exercitar livro inexistente, vazio, um capítulo, capítulo especial, título longo e 60 capítulos de teste. Criar, renomear, cancelar exclusão e confirmar em dados descartáveis.
- [ ] Mover com ponteiro e com comandos de teclado, testar limites, simular erro e reabrir. Conferir numeração editorial e ordem persistida.
- [ ] Mudar o estágio de uma cena sem deslocá-la no manuscrito. A soma das colunas corresponde aos capítulos. O cartão movido é localizável e a falha de salvamento mantém o valor recuperável.
- [ ] Configurar personagem POV, lugar e aparição. Abrir a ficha e conferir os papéis e o livro. Alterar um vínculo e repetir. Em dois livros do mesmo universo, confirmar a origem pelo ID.
- [ ] Em 800 × 600, abrir um capítulo e alternar o quadro sem rolagem horizontal da página. Em janela ampla, verificar aproveitamento do espaço e leitura de sinopses. Inspecionar os dois temas.

## Verificação

Registrar a ordem de IDs antes e depois e capturar grade, quadro e diálogo. Cobrir lacunas em `bookWorkspace.spec.ts` com fixtures próprias. Executar também as verificações comuns.

```bash
npx playwright test uiBookNavigation bookSections historyNavigation phases34Worldbuilding desktopWorkspace
```
