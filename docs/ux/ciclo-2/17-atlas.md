# Fase 17 · Cronologia, calendário fictício e Atlas

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 5 |
| Branch proposta | `feature/worldbuilding-17-timeline-atlas` |
| Requisitos | R02, R05, R07 |
| Depende de | C02, C03, C05 e C06. Oferece C07 |
| Reserva e pontos de entrada | `src/components/codex/timeline/`, `useUniverseTimeline`, serviços de worldbuilding, novos módulos de Atlas, calendário e integração de atalhos do livro |
| Impeccable | `shape` → `layout`, `adapt`, `animate`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Localizar no tempo e no espaço um acontecimento, acompanhar outras histórias simultâneas e voltar ao capítulo de origem. Um escritor de ficção contemporânea deve conseguir usar a cronologia sem configurar mundo fantástico.

## Lotes

**17.1 · Entrada e compatibilidade.** Tornar Linha do tempo visível no Códice e no livro. Preservar a lista editorial atual, ordem manual, descrição, era livre, vínculos de capítulo e entidades. Expor atalhos contextuais nas fichas. Ao mudar a origem, manter o filtro de obra explícito. Permitir eventos sem livro em um universo vazio.

**17.2 · Calendários.** Modelar calendário por contexto, eras, anos, meses com duração e nomes próprios e dias. Guardar data livre original e, opcionalmente, intervalo estruturado com precisão conhecida, aproximada ou desconhecida. Tratar marcos anteriores ao ano inicial, eventos no mesmo instante e períodos que cruzam eras. Validar início e fim sem forçar padrão gregoriano. Não converter rótulos legados automaticamente. Mudanças de calendário com eventos existentes exigem simulação das incompatibilidades.

**17.3 · Três vistas.** Lista editorial, faixas paralelas com zoom e calendário. Itens sem data ficam acessíveis em grupo próprio. Distinguir ordenar manualmente de alterar data. Arraste temporal mostra destino e intervalo antes de confirmar. Permitir filtros por época, local, trama, personagem, volume e capítulo. Oferecer comparação de tempo do mundo com ordem do manuscrito, inclusive flashbacks, e relações de causa e efeito.

**17.4 · Atlas.** Importar imagem local, criar camadas de geografia, política e período, adicionar marcadores, áreas poligonais, trajetos e submapas. Guardar coordenadas normalizadas entre 0 e 1 no referencial da imagem original. Inverter a transformação de zoom e deslocamento ao editar. Pan e zoom não alteram coordenadas. Prevenir ciclos de submapas. Oferecer lista e edição numérica por teclado. Vínculo com evento, lugar e capítulo abre o destino correspondente e conserva o enquadramento ao voltar.

**17.5 · Integração e saída segura.** Filtrar mapa por período e livro. Se a imagem faltar, oferecer relocalização preservando camadas e marcadores. Ao trocar imagem mostrar prévia de reposicionamento. Não apagar ficha, evento ou original compartilhado ao remover marcador. Coordenar inclusão dos mapas em backup antes de liberar gravação.

## Aceite

- [ ] Exibir contexto temporal e local quando conhecidos na consulta esquerda. Abrir evento ou mapa e voltar à mesma consulta, sem inventar datas para eventos de ordem manual.

- [ ] Alternar as três vistas sem perder data livre, ordem, seleção ou evento sem data.
- [ ] Dois eventos simultâneos em faixas diferentes permanecem legíveis. Um flashback não desloca capítulos.
- [ ] Criar marcador com zoom, redimensionar, reabrir e validar erro de posição de até um pixel da imagem original. Repetir após backup.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `fictionCalendar.spec.ts`, `atlasNavigation.spec.ts`, testes de conversão, limites de eras, geometria e restauração de ativos.
- **Entregar:** C07, visão por livro e universo, IDs e filtros para 18, sincronização com C06 e evidências de navegação mapa → evento → capítulo → mapa.

```bash
npx playwright test codexTimelineLayout phases34Worldbuilding bookWorkspace libraryUniverses --project chromium --project firefox
```
