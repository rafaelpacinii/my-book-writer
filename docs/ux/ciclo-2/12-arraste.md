# Fase 12 · Arraste com reorganização em tempo real

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 1 |
| Branch proposta | `feature/ux-12-drag-drop` |
| Requisitos | R05, R01 |
| Depende de | Rodada 0. Combinar C01 com 11. Oferece C02 |
| Reserva e pontos de entrada | `useLibraryDrag`, `useLibraryMove`, `useSeriesBookOrder`, `useChapterDragDrop`, cartões e listas de Biblioteca, detalhe e lateral do editor. Motor compartilhado novo com dono único |
| Impeccable | `shape` → `animate`, `adapt`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Ver o destino antes de soltar, corrigir com o ponteiro e cancelar sem gravar. Os vizinhos precisam abrir espaço na grade e na lista durante o gesto.

## Lotes

**12.1 · Diagnóstico e prova técnica.** Inspecionar arraste HTML, ações de mover e reordenar, breadcrumbs, menus de destino e regras de escopo. Mapear eventos externos de arquivo separadamente. Avaliar [dnd kit com listas múltiplas](https://dndkit.com/react/guides/multiple-sortable-lists/) em uma lista e uma grade responsiva com React 19, Vite, CSP e WebView2. Verificar teclado, overlay, colisões, rolagem e cancelamento. Se a prova falhar, usar Pointer Events e teclado sob o mesmo C02. Registrar decisão antes de introduzir dependências. Não mudar globalmente a configuração de drop do Tauri.

**12.2 · Estado transitório.** No início guardar IDs, ordem confirmada, seleção e foco. Ativar por alça ou limiar de deslocamento que diferencie clique de arraste. Durante o movimento projetar posição pelo alvo e pela metade atravessada. Atualizar somente quando mudar a âncora. Deslocar vizinhos, sinalizar destino e rolar bordas. Tratar vazios, primeira e última posições, saída da janela, perda de captura e mudança de largura. Um destino proibido mostra motivo e não aceita drop.

**12.3 · Persistência.** No drop congelar a intenção e verificar se origem e destino continuam válidos. Uma intenção válida gera uma operação de domínio, nenhuma ao apenas passar o ponteiro. Operações entre coleções devem ser atômicas. Em sucesso reconciliar IDs e foco com a resposta. Em falha remover a projeção, recarregar ordem conhecida e oferecer nova tentativa. Suprimir clique posterior ao gesto. Escape e drop sem alteração não gravam.

**12.4 · Adaptação.** Na Biblioteca diferenciar inserir entre itens de mover para uma coleção. Em visão ordenada por nome ou filtrada, impedir reordenação ambígua e explicar como usar ordem manual. Manter mudança de coleção válida, ações de menu e regras de volumes. No manuscrito e lateral usar a mesma sequência editorial. No quadro atual permitir mudar estágio imediatamente, sem alterar posição editorial. Fase 18 estende o adaptador para tramas. Entregar exemplos para categorias, campos, cronologia e galeria. Atlas e camadas usam coordenadas ou ordenação conforme o alvo.

**12.5 · Acessibilidade.** Alça com nome por item. Espaço inicia, setas movem, Enter ou Espaço confirma, Escape cancela. Preservar comandos existentes de movimentação. Anunciar posição e coleção, evitando anúncios por pixel.

## Aceite

- [ ] Reordenar capítulos à direita com e sem Códice aberto. Redimensionar a divisória não move capítulos. Se uma mudança de layout invalidar o destino durante o arraste, cancelar sem gravar.

- [ ] Teste mantém ponteiro pressionado, comprova deslocamento de vizinhos e zero chamadas de escrita antes do drop.
- [ ] Cancelar, falhar e reabrir preservam a ordem confirmada. Reordenar volumes atualiza a série sem remover capítulos.
- [ ] Arrastar entre estágios preserva ato, sinopse, POV, lugar e entidades. Um capítulo não some se o destino estiver vazio.
- [ ] Importação de arquivos, seleção de texto e clique comum seguem funcionando.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `liveReorder.spec.ts` com mouse mantido, teclado, falha simulada, mudança de contêiner e logs de IDs antes/durante/depois.
- **Entregar:** C02, adaptadores, limites da prova WebView2 e exemplo consumível pelos dois agentes.

```bash
npx playwright test bookWorkspace libraryExplorer librarySeries librarySidebarMove libraryUniverses editorChrome phase10Journeys --project chromium --project firefox
```
