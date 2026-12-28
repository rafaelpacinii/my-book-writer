# Fase 15 · Galeria e referências visuais

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 3 |
| Branch proposta | `feature/worldbuilding-15-gallery` |
| Requisitos | R03, R05, R10 |
| Depende de | C01, C02, C04, C05. Iniciar com fixture do rascunho e integrar contra o serviço real |
| Reserva e pontos de entrada | `Gallery`, `GalleryActions`, `SheetGalleryPreview`, `useCodexGallery`, `CodexImageView`, CSS próprio e serviço de galeria. Codex possui o contêiner do dossiê |
| Impeccable | `shape` → `layout`, `adapt`, `optimize`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Reconhecer imagens rapidamente, consultar detalhes em tamanho natural e ordenar referências sem grandes áreas vazias. Aproveitar tanto fotografias verticais quanto mapas horizontais.

## Lotes

**15.1 · Medição.** Comparar a altura fixa atual da imagem de 220 px, prévia lateral de 156 px e grade de quatro ou seis colunas com a largura útil do painel. Registrar área ocupada, primeira ação e rolagem para 0, 1, 2, 3, 12 e 64 imagens. Reservar espaço conforme proporção conhecida para evitar saltos.

**15.2 · Composição.** Vazio compacto com ação de adicionar. Uma imagem proporcional com altura limitada pela janela. Duas ou três organizadas pela orientação. A partir de quatro, linhas justificadas pelo conjunto de proporções, última linha sem expansão exagerada. Oferecer grade uniforme alternativa. Preservar ordem de leitura, teclado e arraste. Original inteiro no visualizador. Indicar principal e selecionadas também por texto acessível.

**15.3 · Operações.** Importação múltipla local por arquivo, drop e colagem de imagem quando a galeria tiver foco. Não capturar colagem de texto. Reutilizar validação nativa, informar rejeição por arquivo, seleção múltipla, edição de legenda e descrição, imagem principal, reordenação via C02 e exclusão em lote confirmada. Ao remover a principal escolher substituta determinística. Em leitura permitir ampliar. Em edição permitir alterar. Em arquivo bloquear mutações.

**15.4 · Visualizador e desempenho.** Tela cheia, zoom ancorado no ponteiro, deslocamento, ajustar, tamanho real, setas, contador, miniaturas e Escape com retorno de foco. Carregar miniaturas dimensionadas, original sob demanda e liberar recursos descartados. Falha de uma imagem não derruba o conjunto. Compartilhar ativo com Atlas sem duplicação e sem apagar originais referenciados. Manter o limite atual de 64 por ficha.

## Aceite

- [ ] Conferir retrato, ausência de imagem e ampliação na consulta esquerda e na ficha expandida. Carregar miniaturas na lista e preservar posição no retorno.

- [ ] Proporções extremas, orientações misturadas, ativo ausente e 65º arquivo testados. Sem lista vazia reservando área de imagem.
- [ ] Reordenar, trocar principal, reabrir, recuperar de falha e apagar seleção mantêm contagens e imagem coerentes.
- [ ] A miniatura do resumo, catálogo e consulta rápida acompanha a principal. Medir carregamento de originais e memória ao abrir e fechar 64 imagens.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `galleryWorkspace.spec.ts` com lote misto, teclado, seleção múltipla, visualizador e arraste antes do drop. Testar referências e coleta de ativos em Rust.
- **Entregar:** Componentes da galeria, contrato de montagem, miniaturas e lista de verificações para 14, 17 e 20.

```bash
npx playwright test codexSheet codexDossierLayout codexCatalog panelWorkspaces --project chromium --project firefox
```
