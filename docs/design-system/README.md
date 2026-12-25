# Sistema de design editorial

Esta primeira versão documenta os componentes existentes e propõe critérios de
comparação para as páginas internas. A [identidade](../../DESIGN.md) e as
[decisões por rota](../frontend-design.md) continuam vigentes. A moldura global
fica fora do escopo. O catálogo é documentação executável, isolada do aplicativo.

## Explorar

Na raiz do repositório com as dependências de desenvolvimento instaladas, execute

```bash
node docs/design-system/build.mjs
npx tsc -p docs/design-system
node docs/design-system/check.mjs
```

Abra `docs/testes/catalogo-editorial.html` diretamente no navegador. A geração usa
a configuração Vite do projeto em memória e incorpora as fontes, estilos e código
necessários. A validação requer Chromium do Playwright e grava capturas em
`docs/testes/catalogo/`. Os arquivos gerados são locais e ignorados pelo Git.
Para editar com atualização automática, rode `npm run dev` e acesse
`/docs/design-system/index.html` na origem exibida pelo Vite.

Alterne o tema e compare os valores dos tokens. Apague o título para inspecionar
a mensagem de erro, redefina, abra o diálogo e pressione Escape. No seletor final,
compare um acervo vazio com uma busca sem resultados. Os exemplos não persistem
dados, não usam IPC e não reproduzem todos os estados do aplicativo.

## Escala e densidade observadas

Os valores em px descrevem as configurações básicas com raiz de 16 px. São pontos
de partida para escolhas consistentes. Uma variação local precisa ter motivo legível
na tarefa, na área útil ou na tipografia escolhida para a obra.

| Papel | Referência atual | Onde conferir |
| --- | --- | --- |
| Identificação curta | Monoespaçada, 10 px, caixa alta, espaçamento 0,13 em | [workspace.css](../../src/components/shared/workspace.css) |
| Título de página | EB Garamond 400, clamp de 40 a 58 px, entrelinha 1,05 | [PageHeader](../../src/components/shared/PageHeader.tsx) |
| Título de coleção | EB Garamond 25 px nos dois catálogos, 22 px na lista compacta | [Biblioteca](../../src/components/library/LibraryResultsBar.tsx) e [Códice](../../src/components/codex/CodexCatalog.tsx) |
| Rótulo e apoio | Inter 12 px, peso forte para rótulos e regular para apoio | [Input](../../src/components/ui/Input.tsx) |
| Campo de formulário | Inter 14 px, altura 48 px, raio 8 px | [Select](../../src/components/ui/Select.tsx) |
| Filtro compacto | Inter 12 px, altura 40 px | [select.css](../../src/components/ui/select.css) |
| Comando | Inter 14 px, altura mínima 44 px, preenchimento 8 × 16 px | [buttonStyles](../../src/components/ui/buttonStyles.ts) |
| Alternância de visualização | Alvo interno mínimo de 32 px, grupo com contorno | [controls.css](../../src/components/library/controls.css) |
| Indicador de estado | 28 px, texto 12 px, rótulo explícito | [Badge](../../src/components/ui/Badge.tsx) |
| Manuscrito | Família e tamanho do livro, largura confortável no modo contínuo | [Tipografia](../../src/lib/editor/bookTypography.css) |

### Ritmo proposto para os pilotos

| Distância | Intenção |
| --- | --- |
| 4–8 px | Aproximar rótulo, campo, dica e ícone da mesma ação |
| 12–16 px | Separar comandos relacionados ou linhas de formulário |
| 20–24 px | Delimitar grupos de controles, conteúdo e cartões |
| 32 px | Marcar mudança de seção quando houver espaço |

Usar o espaço disponível no painel para decidir quando recolher ferramentas.
Manter uma coluna de leitura confortável no editor e a largura útil nos catálogos.
O limite de largura deste guia serve à leitura da documentação.

## Famílias e invariantes

| Família | Elementos compartilhados | Exceção funcional |
| --- | --- | --- |
| Retomada | Identificação de obra, atualização e destino explícito | Só indicar capítulo se a sessão for conhecida |
| Catálogo | Escopo e filtros locais, título e contagem, grade/lista, criação primeiro | Capas e vínculos na Biblioteca, retratos e classificação no Códice |
| Organização | Obra ativa, ordem, status, acesso ao item e retorno | Ordem do manuscrito, colunas da trama e cronologia têm sentidos diferentes |
| Dossiê | Identidade, campos, vínculo e retorno ao catálogo | Galeria se adapta ao painel e formulários salvam separadamente |
| Escrita | Área textual, estado de salvamento, foco e histórico | Paginação e revisão pertencem ao manuscrito |
| Revisão | Versão ou trecho alvo, ação, consequência e retorno | Restauração preserva a versão substituída |
| Configuração | Grupos de campos, validação próxima e efeito da ação | Preferências locais e dados do livro têm alcances distintos |

## Interações e estados

- **Percurso de teclado.** Ao abrir uma camada modal, entrar nela, manter Tab e
  Shift+Tab dentro dela e devolver o foco ao acionador ao sair. Em painel não modal,
  manter a área de trabalho acessível. Escape começa pela camada ativa mais interna.
- **Consulta.** Registrar a posição do texto antes de abrir o Códice. Verificar
  consulta pela barra e por Mais, busca e fechamento, sem perder seleção ou rascunho.
- **Carregamento.** [LoadingRegion](../../src/components/ui/LoadingRegion.tsx) fornece
  estado ocupado e atraso para [Skeleton](../../src/components/ui/Skeleton.tsx).
  Manter o conteúdo durante revalidação.
- **Ausência.** Separar falta de contexto, coleção vazia e filtro sem resultados.
  Oferecer escolher contexto, criar ou limpar busca, respectivamente.
- **Erro.** [ErrorState](../../src/components/shared/ErrorState.tsx) permite nova tentativa.
  Manter dados recuperáveis e só anunciar sucesso após confirmação da persistência.
- **Movimento.** Conferir os [tempos compartilhados](../../src/components/shared/interactions.css)
  e preferência de movimento reduzido. Não remontar formulários para animar.
  O [Card](../../src/components/ui/Card.tsx) ainda usa transition-all e as variantes de
  botão declaram 150 ms. Verificar a cascata antes de normalizar esses casos.

## Regressão dos catálogos · Biblioteca e Códice

A [composição aprovada](../frontend-design.md#composição-aprovada-para-biblioteca-e-códice)
começa em grade e oferece a lista pelo seletor. O [teste adaptativo](../../src/tests/e2e/adaptiveCatalog.spec.ts)
cobre teclado, busca e visibilidade das duas opções.

1. Comparar as duas rotas com um resultado fictício e uma lista extensa, em grade e lista.
2. Em 800 × 600, observar se o primeiro item é identificável antes de rolar, sem
   perder a criação na primeira posição. Repetir em 1440 × 900 e 1920 × 1080.
3. Avaliar a mesma hierarquia para título, contagem e alternância. Comparar a
   borda e o nome acessível da criação. Registrar as divergências justificadas.
4. Alternar temas e menu compacto/expandido. Abrir item, voltar e conferir escopo,
   busca, rolagem e foco. Incluir erro, vazio e teclado.
5. Comparar as rotas com as referências revisadas. As medições da Fase 1 são históricas.
