# My Book Writer · Manual de execução das fases 11–22

**Ciclo 2 · Codex e Antigravity · Planejamento para implementação.** Base inspecionada em 25/12/2026, `develop` em `a5c9b55`, após o PR #138. Esta numeração continua a [trilha de UX](../README.md). O roadmap funcional tem outra numeração. Revisão de 27/12/2026. Rodada 1 integrada. A [fase 13B](13b-codice-contextual.md) está em andamento. As fichas desta pasta são a fonte do manual consolidado em docs/testes. Atualizar as duas edições após cada revisão.

O escritor deve poder criar um universo, planejar uma história, consultar a ficha certa enquanto escreve, voltar à mesma frase e preparar o livro sem sair do ambiente local. O critério de sucesso é conseguir realizar essa jornada sem perder conteúdo, contexto, posição ou histórico.

## Revisão da navegação · 27/12/2026

Na [fase 13B](13b-codice-contextual.md), o botão abaixo de Biblioteca abre o Códice com deslizamento pela esquerda. No editor, Capítulos passa para a direita. A [fase 20](20-paineis.md) avalia Revisão e Histórico como abas desse mesmo painel direito. O contrato [C10](contratos.md) define a distribuição do espaço, a recuperação do foco e a alternativa com movimento reduzido. Validar nas [jornadas J9–J15](22-validacao.md).

## Comece aqui

1. Leia este índice, o [acordo de trabalho](coordenacao.md) e os [contratos de produto e dados](contratos.md). Estes três capítulos valem para todas as fases. Leia a ficha da sua fase e os contratos oferecidos pela fase vizinha.
2. Para iniciar em duas sessões, use o [prompt do Codex](prompt-codex.md) e o [prompt do Antigravity](prompt-antigravity.md). Ambos começam pela preparação e podem avançar na primeira rodada sem esperar pelo outro em arquivos exclusivos.
3. Confira a versão real de `develop`, [TASK.md](../../../TASK.md), PRs e reservas. Este documento especifica o destino. O código e os testes comprovam a situação atual. Não confunda resultados do ciclo anterior com evidência nova.
4. Cada fase segue a ordem de seus lotes. Entregue partes revisáveis. Em cada passagem registre prova de funcionamento, limitações, artefatos e o que o outro agente já pode consumir. A Fase 22 repete a jornada completa.

## Rodadas e responsáveis

As dez solicitações são **essenciais**. A ordem abaixo resolve dependências. A fase 19 começa cedo porque o trabalho de capas é independente da enciclopédia.

| Rodada | Codex | Antigravity | Condição para integrar |
|---|---|---|---|
| 0 · Preparação | Mapear operações, persistência, tipos e colisões de arquivos | Inventariar controles, estados, telas e capturas atuais | Ambos usam o mesmo SHA de referência e os contratos deste manual |
| 1 · Interações | [12 · Arraste em tempo real](12-arraste.md) | [11 · Movimento global](11-movimento.md) | Integrar 11 antes de 12. Revalidar hover durante arraste |
| 2 · Estrutura | [13 · Central de mundo](13-central.md) | [19 · Estúdio de capas](19-capas.md) | Integrar primeiro dados comuns de 13, depois capas. Revalidar backup conjunto |
| 2 · Evolução do Códice | Conferir contratos e passagem para 14 | [13B · Códice contextual](13b-codice-contextual.md) | Validar C03 v3 e antecipar C10 antes da integração das fichas |
| 3 · Ficha | [14 · Criação e leitura](14-fichas.md) | [15 · Galeria](15-galeria.md) | 14 fornece rascunho e slots. 15 fornece galeria. Codex conecta os dois |
| 4 · Consulta | [16 · Relações e continuidade](16-relacoes.md) | [20 · Painéis do editor](20-paineis.md) | 20 usa contrato de 13 e 14. Após 16, testar contexto temporal real |
| 5 · Espaço e texto | [17 · Cronologia e Atlas](17-atlas.md) | [21 · Ferramentas de escrita](21-escrita.md) | Integrar mudanças nativas em ordem. Repetir dados, exportação e editor |
| 6 · Planejamento | [18 · Tramas narrativas](18-tramas.md) | Integrar 20 e 21 com 16–18, verificar cobertura visual dos módulos novos | Cada agente exercita o fluxo que recebeu do outro |
| 7 · Validação | [22 · Migrações, backup, jornada e consolidação](22-validacao.md) | [22 · Interface, acessibilidade e regressões](22-validacao.md) | Evidência por requisito no mesmo SHA integrado |

É permitido adiantar inventário, desenho, fixtures e testes independentes. Nunca integrar um consumidor com dados fictícios no fluxo de produção. A passagem entre rodadas depende dos contratos consumidos, não de um calendário.

## Rastreabilidade das dez solicitações

| ID | Requisito | Fases | Prova mínima de conclusão |
|---|---|---|---|
| R01 | Hover em todos os links e botões | 11 + todas | Inventário sem lacunas, inclusive nos componentes novos e portais |
| R02 | Worldbuilding integrado à escrita | 13, 13B, 14, 16, 17, 18, 20, 21 | Um mundo acessível por duas obras, consultado no capítulo correto |
| R03 | Melhor uso do espaço e galeria | 13, 14, 15 | Fichas e imagens mistas sem trilhos vazios, distorção ou cortes na ampliação |
| R04 | Todos | 13, 13B, 20 | Busca entre tipos na enciclopédia e no editor |
| R05 | Arraste em tempo real em todo o app | 12, 14, 15, 17, 18, 19 | Vizinhos se movem antes do drop e cancelamento recupera a ordem |
| R06 | Editor de capa proporcional | 19, 21 | Reabrir composição e validar proporção e saídas |
| R07 | Cronologia e trama encontráveis | 13, 17, 18 | Entrada direta pelo livro e Códice, retorno com contexto |
| R08 | Consulta, revisão e histórico consistentes | 13B, 20 | Códice à esquerda e Capítulos à direita. Alternar Revisão e Histórico sem perder o trecho |
| R09 | Alinhamento, pesquisa e produtividade | 21 | Editar, substituir, desfazer, reabrir e comparar exportações |
| R10 | Criação completa e visualização inicial | 14, 15 | Preencher o modelo, concluir, reabrir em leitura e editar conscientemente |

## Premissas de planejamento

As decisões de produto abaixo detalham os pedidos e incluem propostas para os pontos em aberto. Registre qualquer decisão posterior que os substitua **antes** de congelar esquema, obrigatoriedade ou comportamento destrutivo.

- O Códice concentra a construção de mundo. Um universo pode existir sem livro. A biblioteca e a navegação global permanecem reconhecíveis.
- Para concluir uma ficha pelo fluxo completo, exigir o preenchimento de todos os campos aplicáveis do modelo. Enquanto faltarem dados, oferecer rascunho recuperável. O cadastro rápido explícito de 13B cria uma ficha mínima que pode ser enriquecida depois. A proposta considera anexos e vínculos externos opcionais quando o modelo não os exige, para permitir criar a primeira ficha do mundo.
- Tramas nomeadas aceitam múltiplos vínculos por capítulo. O estágio de escrita continua independente. Mapas partem de imagens locais com camadas e calendários próprios.
- A capa frontal tem camadas e inclusão opcional nas três saídas. Lombada, contracapa e desenho de terrenos do zero ficam fora desta proposta.
- Busca e substituição cobrem seleção, capítulo e livro. Alterações em lote exigem prévia, confirmação e recuperação.
- Permanecem fora do escopo a publicação automática, a sincronização obrigatória, o uso de IA remota e qualquer mudança em manuscritos reais para obter evidências.

## Pesquisa que orienta as escolhas

| Referência verificada no planejamento | Aplicação e limite |
|---|---|
| [World Anvil · Chronicles](https://www.worldanvil.com/learn/chronicles/chronicles) e [Maps](https://www.worldanvil.com/learn/map-making/maps) | Relacionar períodos, faixas de eventos e camadas geográficas. Manter cronologia útil mesmo sem mapa |
| [Novelcrafter · Anatomy of a Codex Entry](https://www.novelcrafter.com/help/docs/codex/anatomy-codex-entry) e [Progressions](https://www.novelcrafter.com/features/codex) | Aliases e evolução da ficha por momento narrativo. Detecção local sem inferir fatos |
| [Kanka · Connections](https://docs.kanka.io/en/latest/features/connections.html) | Separar relações declaradas de referências inversas e manter lista além do grafo |
| [Plottr · Plotlines](https://docs.plottr.com/article/56-timeline-plotlines) e [Scene Cards](https://docs.plottr.com/article/57-timeline-scene-cards) | Arcos e subtramas cruzam a obra. Um capítulo conserva um único texto |
| [LegendKeeper · Worldbuilding](https://www.legendkeeper.com/features-worldbuilding/) e [Campfire · Templates](https://www.campfirewriting.com/learn/templates-tutorial) | Navegação por referências e estruturas reutilizáveis sem copiar conteúdo pessoal |
| [Scrivener · Find and Replace](https://www.literatureandlatte.com/blog/find-and-replace-text-in-your-scrivener-projects) | Pesquisa com escopo explícito. Adicionar proteção transacional à troca em lote |
| [KDP · Cover Creator](https://kdp.amazon.com/en_US/help/topic/G201113520) | Enquadramento e prévia. Dimensões vêm do formato da obra |

As referências explicam interações. A identidade, os ativos e as composições do My Book Writer permanecem próprios.
