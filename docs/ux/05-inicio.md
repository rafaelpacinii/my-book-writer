# Fase 5 · Início e retomada

[Plano e critérios comuns](README.md) · Codex · Branch sugerida `feature/ux-05-inicio` · Rota `/home`

**Objetivo** — ao abrir o aplicativo, identificar a obra mais recente e chegar ao destino correto com uma ação. Sem livros, oferecer a primeira criação. Usar a Biblioteca como referência para capa, títulos e ações.

## Decisão e passagem para a Fase 6

O usuário escolheu B em 25/12/2026. A composição compacta tem capa à esquerda,
metas opcionais e até três outras obras recentes. [Contrato do Início](../frontend-design.md).
O destino segue sendo `/books/view?bookId=…`. Ao voltar pelo histórico, preservar a
entrada de origem para o Início recuperar o foco pelo link. Evitar substituir o
histórico da obra por uma navegação nova para `/home`. A obra mais recente segue
o critério de atualização da Biblioteca, inclusive para datas SQLite e desempates.
Testes em [homeResume.spec.ts](../../src/tests/e2e/homeResume.spec.ts).

## Escopo e fronteiras

- Reservar [home](../../src/components/home/), incluindo `Main`, `Greeting`, `ContinueCard`, `BookObject`, `ContinueArtwork`, `EmptyHomeCard`, `HomeWritingGoalsCard`, `RecentBooks`, `PersistenceNotice` e `HomeSkeleton`. Preferir CSS local. Conferir consumidores antes de alterar uma classe global.
- [Main](../../src/components/home/Main.tsx) seleciona a obra pelo maior `updated_at`. [ContinueCard](../../src/components/home/ContinueCard.tsx) abre `/books/view?bookId=…`. Não há evidência de sessão do capítulo nesse cálculo. Usar “Retomar meu livro” e evitar prometer o ponto exato de escrita.
- O Início consome metas, perfil e livros. Configuração pertence à [Fase 9](09-preparacao.md), capítulos à [6](06-livro.md). Preservar os destinos Biblioteca e Novo livro e o aviso sobre persistência. A lista de recentes da Biblioteca continua disponível por lá.

## Implementação por lotes

1. **5.1 · Fluxo inicial**. Capturar sem perfil carregado, perfil sem obras, uma obra e várias. Verificar saudação, ordem de leitura, posição da primeira ação e destino. Comparar a retomada com capa à direita e uma alternativa compacta com capa à esquerda. Na proposta compacta, usar o espaço economizado para progresso e atalhos. Obter a escolha antes de aplicar nova direção.
2. **5.2 · Retomada**. Colocar título, autoria, última alteração e comando de abertura no mesmo grupo. Separar a capa decorativa do nome acessível do link. Em janela curta, reduzir a área de ilustração antes de reduzir legibilidade. Em janela larga, aproximar a meta da obra e usar a largura sem alongar os parágrafos. Não impor um teto ao espaço de trabalho inteiro.
3. **5.3 · Complementos**. Manter metas opcionais, distinguir diária e da obra pelo texto e fornecer números além da barra de cor. Sem meta configurada, liberar o espaço. Na comparação, avaliar até três outras obras recentes com o mesmo critério de ordenação, sem repetir a principal. Só incluir se aprovado. Manter acesso a todas pela Biblioteca.
4. **5.4 · Recuperação**. Durante carregamento, reservar geometria próxima do resultado. Evitar piscar o vazio antes de conhecer os livros. Se houver dados conhecidos e falha, manter a obra visível e oferecer nova tentativa. Rever o foco depois de tentar novamente e de voltar do livro.

## Aceite

- [ ] Em 800 × 600 com dados de teste curtos, o nome e a ação primária cabem na primeira tela. Sem livros, a ação leva à criação e não há capa fictícia de obra real.
- [ ] Com três livros fora de ordem e dois com títulos semelhantes, abrir o ID de maior atualização. Após editar outra obra e voltar, a retomada corresponde aos dados confirmados.
- [ ] Nome de autor ausente, título longo, progresso acima da meta e ausência de meta mantêm rótulos legíveis e ações alcançáveis.
- [ ] Navegar com Tab, Enter e Voltar sem salto para o menu global. Repetir com falha de listagem e nova tentativa, nos dois temas.
- [ ] Registrar comparação Início → Livro → Início e Início → Biblioteca. Comunicar à Fase 6 o destino e o comportamento do retorno.

## Verificação

Adicionar casos de ordenação, ausência e recuperação em `homeResume.spec.ts` se ainda descobertos. Conferir as referências de Início separadamente das demais rotas em `uiVisual`. Executar também as verificações do índice.

```bash
npx playwright test uiEditorial uiVisual uiStates uiNavigation libraryRecentBooks phases34Worldbuilding
```
