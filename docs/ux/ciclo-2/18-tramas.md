# Fase 18 · Tramas, subtramas e planejamento narrativo

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 6 |
| Branch proposta | `feature/worldbuilding-18-plot` |
| Requisitos | R02, R05, R07 |
| Depende de | C02, C03, C06, C07. Reusar a mudança de estágio de 12 |
| Reserva e pontos de entrada | `src/components/books/detail/`, `useBookPlotBoard`, planejamento do Códice e serviço de tramas. Antigravity consome a API nos painéis |
| Impeccable | `shape` → `layout`, `distill`, `animate`, `adapt` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Encontrar **Capítulos · Tramas · Linha do tempo** na página do livro. Planejar uma subtrama sem deslocar a sequência editorial, consultar um arco entre volumes e ir direto ao texto.

## Lotes

**18.1 · Modelo.** Trama tem ID, contexto, nome, descrição, identificação visual acompanhada de texto, eventual trama-pai, personagens, acontecimentos e vínculos de capítulo. Bloquear ciclos de subtrama. Relação capítulo–trama é única por par e tem ordem própria. Atos e partes preservam rótulos atuais. Estágios existentes continuam em `PLOT_STATUS_ORDER`, com padrão atual de rascunho. Não migrar estágio para trama.

**18.2 · Vistas.** Manuscrito mantém sequência editorial. Progresso mantém Ideia, Rascunho, Revisado e Finalizado. Tramas exibe colunas nomeadas e grupo Sem trama. Estrutura reúne atos, partes e pontos de virada. Linha narrativa cruza capítulos com tramas e personagens. Criar atalhos pelo Códice filtrado por universo ou obra. Em área estreita permitir escolha da coluna e destino sem rolagem horizontal da página inteira.

**18.3 · Semântica do gesto.**

| Gesto | Altera | Não altera |
|---|---|---|
| Mover entre estágios | Estágio e posição local do cartão | Manuscrito, data, tramas e vínculos |
| Arrastar de trama A para B | Associação A e posição em B | Demais tramas, capítulo e estágio |
| Associar também a B | Cria vínculo se ausente | Associação A e conteúdo |
| Mover dentro de trama | Ordem daquela associação | Demais ordens |
| Arrastar em Capítulos | Sequência editorial | Data e ordem interna das tramas |

Se B já contiver o capítulo, impedir duplicata e oferecer removê-lo apenas de A. Sem trama representa zero vínculos. Mover para lá quando houver várias associações exige explicar o efeito antes de remover todas. Excluir trama conserva manuscrito, estágios e eventos. Apresentar impacto nas subtramas sem exclusão em cascata implícita.

**18.4 · Consulta.** Mostrar título, número editorial ou tipo especial, sinopse, ato, estágio, POV, local, personagens, eventos e demais tramas. Preservar edição completa e mudança rápida. Contar capítulos distintos no total e associações por trama. Indicar o volume quando houver mais de um. Retornar pelo ID, com vista, zoom e filtro anteriores.

## Aceite

- [ ] Mostrar tramas, ato e estágio do capítulo na consulta quando disponíveis. Abrir a trama escolhida e retornar sem alterar vínculos ou ordem editorial.

- [ ] Capítulo em duas tramas continua com um único texto. A soma das colunas de progresso equivale à quantidade de capítulos. Tramas podem ter mais associações que capítulos.
- [ ] Testar arraste, alternativa de teclado, destino vazio, conflito, cancelamento, duplo envio e reabertura.
- [ ] Abrir o mesmo arco pelo livro e pelo universo mostra os mesmos dados com filtros explícitos. Nenhuma associação atravessa perfis.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `plotLanes.spec.ts` com matriz de IDs, ordens e associações antes e depois de cada operação. Testes transacionais de conflito e remoção.
- **Entregar:** C08, mapa de navegação, dados de duas tramas paralelas e lista das operações que preservam o manuscrito.

```bash
npx playwright test bookWorkspace phases34Worldbuilding historyNavigation uiBookNavigation --project chromium --project firefox
```
