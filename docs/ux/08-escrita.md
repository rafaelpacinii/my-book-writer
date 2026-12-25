# Fase 8 · Escrita, consulta, revisão e versões

[Plano e critérios comuns](README.md) · Codex · Branch sugerida `feature/ux-08-escrita`

**Objetivo** — manter o trecho em edição, o estado de salvamento e o caminho de volta durante consultas e revisão. A aprovação visual depende de demonstrar que seleção, cursor, texto e histórico sobrevivem às mudanças de painel.

## Escopo e fronteiras

| Área | Responsabilidade | Limite |
| --- | --- | --- |
| `/books/editor` · [editor](../../src/components/books/editor/) | Ferramentas, foco, modos contínuo e paginado, consulta rápida, revisão e indicadores | Preservar os IDs do livro e capítulo, comandos e tipografia configurável |
| `/books/versions` · [versões](../../src/components/books/versions/) | Seleção, comparação, restauração e retorno | Preservar `versionId`, revisão esperada e cópia de segurança |
| `/codex/editor` · [editor narrativo](../../src/components/codex/editor/) | Documento da ficha, histórico e retorno | Manter a escrita focada e os recursos próprios do documento |

Reservar os arquivos concretos de cada lote. Alinhar os consumidores de `EditorToolbar` e `EditorSaveIndicator` no mesmo PR. A [Fase 7](07-fichas.md) mantém o link e o destino da ficha. A [9](09-preparacao.md) mantém a prévia e preferências. Mudanças no motor de paginação, cálculo de layout, CSS tipográfico compartilhado ou persistência devem ser analisadas separadamente pelo impacto.

## Implementação por lotes

1. **8.1 · Linha de base**. Instrumentar dados de teste com parágrafos repetidos, texto acentuado, seleção entre palavras, quebra de página e capítulo longo. Registrar ID, texto, posição lógica da seleção, primeiro trecho visível, modo, zoom e indicação de salvamento. Comparar barra contextual compacta e agrupamento por frequência com Mais. Apresentar alternativas antes da implementação.
2. **8.2 · Ferramentas**. Mapear cada comando atual para posição larga e estreita, incluindo navegação de capítulos, formatação, desfazer/refazer, inserção, fonte, controles de página, configurações, revisão e histórico. Preservar atalhos e modo foco. O estado de gravação deve ser legível no fluxo de escrita. Manter contagem e meta discretas. Evitar remontar o editor ao redimensionar.
3. **8.3 · Consulta rápida**. Em `EditorQuickPeekPanel` e `QuickPeek*`, repetir os nomes, imagem e hierarquia de consulta da ficha aprovada. Testar entrada direta e por Mais. Em largura suficiente, permitir consulta ao lado do texto. Quando houver sobreposição, explicitar como fechar e evitar foco em conteúdo encoberto. Preservar busca, tipo, detalhe, retorno e vínculo/desvínculo do capítulo. Escape começa pela camada mais interna.
4. **8.4 · Revisão e versões**. Identificar trecho ou versão, estado atual e consequência da ação. Preservar operações existentes, comparação, histórico manual e automático e confirmação de restauração. Em conflito de revisão, manter o rascunho e apresentar o caminho de recuperação. Aplicar [regras editoriais](../BUSINESS_RULES.md) sem alterar a política de snapshots.
5. **8.5 · Documento narrativo**. Reusar convenções de salvamento e histórico, mantendo a volta à ficha da entidade e consulta de contextos arquivados. Evitar trazer controles de capítulos, paginação ou exportação do manuscrito para esse editor.

## Aceite

- [ ] Selecionar trecho no meio do capítulo, abrir Mais → Códice, buscar, abrir detalhe e fechar. O foco volta ao destino combinado, o trecho não se perde e digitar continua no ponto esperado. Repetir pela barra e no modo foco.
- [ ] Em 800 × 600 e janela larga, redimensionar com edição pendente. Confirmar texto e seleção lógica. Em paginação, permitir recomposição das páginas e conferir o mesmo trecho, sem exigir o mesmo pixel.
- [ ] Testar atalhos, colagem, acentos, composição de caracteres, quebras de linha, zoom, desfazer/refazer e troca de capítulo. Nenhum atalho do editor deve disparar ao preencher a busca.
- [ ] Simular falha, gravação lenta e revisão concorrente. Conferir que o estado salvo corresponde à revisão confirmada. Restaurar em dados fictícios e verificar a cópia anterior, inclusive no documento narrativo.
- [ ] Validar nos dois temas, movimento reduzido e leitura de alterações sem depender somente de cor. Anexar comparação curta de escrita, consulta, revisão e retorno. Sinalizar separadamente o que exige IME e WebView2 reais.

## Verificação

Cobrir a seleção após consulta em `editorCodexReturn.spec.ts` se faltar. Rodar por lotes e repetir a jornada completa no fim, junto das verificações comuns.

```bash
npx playwright test editorChrome caretNavigation lineBreakNavigation pagedCaret pagedEditor
npx playwright test review versionHistory phases34Worldbuilding historyNavigation
```
