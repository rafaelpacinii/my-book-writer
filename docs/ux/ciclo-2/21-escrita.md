# Fase 21 · Ferramentas profissionais de escrita

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 5 e integração na 6 |
| Branch proposta | `feature/editor-21-writing-tools` |
| Requisitos | R09, R08, R02 |
| Depende de | C01, C06, C09 e C10. Contrato transacional com Codex para C11 |
| Reserva e pontos de entrada | Editores do livro e Códice, `textFormatting`, busca, atalhos, prévia, exportação e serviço de capítulos. Reservar mudanças de contrato antes de alterar motor compartilhado |
| Impeccable | `shape` → `distill`, `layout`, `clarify`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Formatar o trecho em uso, localizar uma passagem, corrigir ocorrências e verificar o resultado sem interromper o raciocínio. Preservar acesso direto à barra A e evitar uma faixa permanente para cada ferramenta.

## Lotes

**21.1 · Formatação.** Inventariar comandos prontos e atalhos. A implementação atual já reconhece esquerda, centro e justificar. Expor os quatro alinhamentos, incluindo direita, com estado atual e misto. Aplicar aos blocos da seleção. Preservar direção, cursor, digitação por composição, desfazer/refazer e histórico. Acrescentar tachado, sobrescrito, subscrito, recuos, listas, estilos de parágrafo, títulos, limpar formatação e quebras de cena e página. Não confundir a quebra explícita com a divisão automática do modo paginado.

**21.2 · Contrato de texto.** Definir representação segura e compatível para cada ação em documento salvo, serialização, sanitização, comparação e saídas. O sanitizador atual aceita os quatro valores de alinhamento. Verificar a aplicação real no DOCX, PDF e EPUB. Não liberar comandos que perdem dados ao reabrir. Testar os dois consumidores da barra e manter o editor narrativo livre de comandos exclusivos de paginação, capítulo e exportação.

**21.3 · Localizar.** Ctrl+F abre busca e Ctrl+H substituição após verificar conflitos com atalhos personalizados. Escopos de seleção, capítulo e livro. Começar no capítulo. Próxima e anterior por Enter e Shift+Enter, Escape fecha e restaura a origem. Mostrar posição e total, lista por capítulo e contexto da ocorrência. Respeitar palavra inteira, caixa e opção de ignorar acentos. Suportar texto fragmentado por negrito, itálico ou marcação interna. Mapear offsets normalizados ao texto original. Nunca persistir marcações de destaque. Histórico e comentários não são alvos de troca global.

**21.4 · Substituir.** Permitir uma ocorrência, todas da seleção, capítulo e livro. Congelar seleção de origem antes de focar busca. Para lote, confirmar o rascunho atual, gerar prévia com trechos antes/depois e contagem, permitir excluir capítulos e confirmar. Revalidar revisões, aplicar em ordem reversa de posição, preservar formatação circundante, criar cópia de segurança por capítulo e confirmar tudo na mesma transação. Se um capítulo mudar, abortar o conjunto, informar quais mudaram, manter a proposta e oferecer recalcular. Atualizar índice, comentários, menções, metas e telas apenas após confirmação. Histórico local do editor acompanha edições individuais. A recuperação do lote usa as cópias anteriores.

**21.5 · Escrita concentrada.** Oferecer modo máquina de escrever, destaque de parágrafo, contagem e tempo da seleção, metas de sessão e visualização de caracteres invisíveis. Preferências locais reversíveis. Efeitos de leitura não mudam texto, altura calculada das páginas ou exportação.

**21.6 · Navegação e análise.** Marcadores com âncoras, notas rápidas, navegador de cenas, paleta de comandos pesquisável, referências ao Códice, frequência de palavras e revisão tipográfica opcional para espaços, aspas e diálogo. Cada aviso aponta para a ocorrência e oferece ignorar. Inserção de referência exige ação deliberada. Notas e marcadores não entram na prosa exportada. Calcular análises locais fora do caminho de digitação e descartar resultados obsoletos.

## Aceite

- [ ] Consultar, criar ou vincular ficha pela seleção no Códice à esquerda. Permitir escolher entre homônimos, ver aparições e confirmar sugestões. Pré-preencher nome para trecho curto e resumo para várias linhas. Preservar texto, seleção, desfazer e composição IME. Verificar conflitos de atalhos.

- [ ] Formatar seleção em múltiplos parágrafos, colar, salvar, reabrir, desfazer e comparar prévia e saídas nativas. Nenhuma mudança silenciosa de conteúdo.
- [ ] Encontrar “Amélia” com variações de caixa e acentos, inclusive atravessando estilos. Destacar sem sujar o documento. Testar zero resultados e substituição vazia.
- [ ] Simular falha de disco, gravação demorada e revisão concorrente no segundo de três capítulos. Não alterar nenhum parcialmente. Restaurar a versão anterior e verificar comentários.
- [ ] Repetir com editor narrativo, modos de escrita, textos longos e atalhos personalizados. Registrar IME real separadamente.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `editorFormatting.spec.ts`, `manuscriptSearch.spec.ts`, `writingTools.spec.ts` e testes Rust de substituição, recuperação e paridade de exportação.
- **Entregar:** C11, inventário de atalhos, matriz comando × superfície × formato e ocorrências verificadas com revisões e snapshots.

```bash
npx playwright test editorChrome editorCodexReturn caretNavigation lineBreakNavigation pagedCaret pagedEditor review versionHistory bookPreview exportAudit pdfExport --project chromium --project firefox
```
