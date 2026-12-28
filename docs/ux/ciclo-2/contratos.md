# Contratos de produto, dados e integração

[Índice](README.md) · [Coordenação](coordenacao.md) · [Regras editoriais](../../BUSINESS_RULES.md) · [Dados do Códice](../../codex-data.md)

## Invariantes

1. **Offline e propriedade.** O perfil local é o limite externo. Sempre validar o perfil, o objeto e o escopo no serviço nativo, mesmo com IDs vindos da interface. Um livro avulso usa seu Códice. Um livro associado consulta o universo ativo ou, em série independente, o acervo da série. Preservar o livro de origem para retorno, manuscrito, POV e aparições.
2. **Mudança de escopo.** Ao promover um livro para universo, migrar os dados locais aplicáveis e seus vínculos na mesma transação, preservando IDs. Ao desassociar, não copiar nem apagar entidades compartilhadas. Impedir novas ligações inválidas, não exibir dados de outro escopo e sinalizar referências indisponíveis sem expor conteúdo. Antes de executar exibir impacto. Contextos arquivados permitem leitura e bloqueiam mutações inclusive por arraste, teclado e IPC.
3. **Integridade.** IDs estáveis identificam fichas, capítulos, versões, eventos e relações. Nomes, ordem, índice da grade e posição de rolagem nunca identificam um registro. Atualizar estado confirmado e publicar mudanças somente após persistir. Descartar respostas antigas após mudança de perfil, livro, universo, aba, busca ou restauração.
4. **Proteção da escrita.** Preservar revisão esperada, rascunho em falha, ancoragem de comentários e histórico manual e automático. Não mudar os gatilhos atuais de snapshots. Restauração cria cópia prévia na mesma transação. Substituição em lote acrescenta cópia própria por capítulo afetado. Conflito nunca sobrescreve conteúdo mais novo.
5. **Portabilidade.** SQLite e ativos locais são a fonte de verdade. A prévia web tem implementações de teste correspondentes. Não criar backend obrigatório, serviço de imagens remoto ou dependência de IA. Não usar dados do escritor como fixture.

## Fronteiras propostas

Nomes novos são propostas de interface interna para alinhar trabalho paralelo. Antes de criar uma API, localizar a equivalente, preservar o contrato público compatível e registrar o nome efetivo. Ampliar os módulos em [clientes tipados](../../../src/lib/api/), [dados e invalidação](../../../src/lib/data/) e [camada nativa](../../../src-tauri/src/). O caminho nativo é comando → serviço → repositório → SQLite.

| Contrato | Provedor → consumidor | Entrada, saída e falha observável |
|---|---|---|
| C01 · Movimento | 11 → todas | Variante visual, tokens e atributos de estado. Hover, foco, pressão, desabilitado, ocupado e arrastando. Sem mudanças geométricas |
| C02 · Arraste | 12 → 14, 15, 17, 18, 19 | ID, coleção de origem e destino, âncora vizinha, lado e intenção. Projeção temporária. Confirmação retorna lista canônica. Cancelamento sem escrita |
| C03 · Escopo e tipos | 13 e 13B → 14–18, 20 e 21 | Perfil + exatamente um livro, série ou universo. O projeto pedido fica na rota. O acervo efetivo é universo ativo, série ativa ou livro avulso, nessa ordem. Fichas e eventos preservam origens. Arquivos são consultáveis, tipos têm capacidades e Todos é um filtro |
| C04 · Ficha | 14 → 15, 16, 20 | Rascunho identificado, versão do modelo, identidade, campos, referências, documentos e IDs de ativos preparados. Conclusão idempotente devolve a ficha completa ou erros por campo |
| C05 · Ativos | 19 + Codex → 14, 15, 17 | Importação validada, original, dimensões, miniatura, tipo, proprietário e referências. Sem caminhos arbitrários. Não apagar original compartilhado |
| C06 · Consulta contextual | 16 → 17, 18, 20, 21 | Ficha + origem + ponto narrativo ou instante histórico. Retornar estado vigente, proveniência, mudanças conhecidas, referências e sugestões separadas |
| C07 · Tempo e espaço | 17 → 18, 20 | Evento, intervalo opcional, calendário, faixa, entidades, capítulo e marcador. Ordem manual preservada quando faltar data |
| C08 · Tramas | 18 → livro, Códice, editor | Associação trama–capítulo, posição local, ato, estágio e versão da ordem. Separar mover, incluir, desvincular e editar estágio |
| C09 · Capa | 19 → Biblioteca, Início, livro, exportação | Projeto com revisão, formato, ativos e camadas. Render confirmado atualiza miniatura e arte final. Cancelar mantém versão anterior |
| C10 · Editor | 13B → 20 → 21 | Abertura independente das laterais, vista direita, origem e foco por lado, seleção orientada, capítulo, revisão, modo, zoom e âncora visível. Restaurar apenas se ainda válido |
| C11 · Operação em lote | 21 → 22 | Proposta com escopo, ocorrências, capítulos e revisões. Confirmar em transação ou retornar conflito sem alteração parcial |

## Consumo do C03 v3 (13B · Códice contextual)

O C03 v3 estende o C03 v2 separando explicitamente três informações:

1. **Projeto aberto** (`opened_project`): onde o escritor está trabalhando (`book`, `series` ou `universe`).
2. **Proprietário do Códice** (`owner`): acervo efetivo onde as fichas são armazenadas (universo ativo → série ativa → livro avulso).
3. **Abrangência da consulta** (`coverage`): recorte priorizado na interface (`chapter`, `book`, `series` ou `universe`), validado para pertencer sempre ao mesmo proprietário.

Alterar a abrangência nunca altera o proprietário, move fichas ou troca a obra aberta. As associações explícitas ficha ↔ livro/série (`codex_entity_work_links`) somam-se aos vínculos narrativos reais (`chapter_codex_links`, `chapter_plot_metadata`, `timeline_events`) sem interpretar `origin_book_id` / `origin_series_id` automaticamente como aparição atual. Remover uma associação explícita nunca apaga vínculos narrativos.

O histórico de consultas (`codex_entity_views`) permanece separado de `codex_entities.updated_at` e é no-op seguro em contextos arquivados. A retomada da escrita (`book_writing_resume`) e as preferências do painel (`codex_panel_preferences`) são isoladas por perfil.

## C10 · Laterais do editor

Conforme o adendo aprovado na fase 13.1, a barra principal (`Início` → `Biblioteca` → `Códice`) abre o **Códice à direita**, coexistindo com **Capítulos à esquerda** (`[Menu principal] [Capítulos] [Editor] [Códice]`). Na antecipação parcial da fase 20, **Códice**, **Revisão** e **Histórico** compartilham a região lateral direita com exclusão mútua (apenas um ativo por vez), preservando rascunhos, comentários e versões em preparação na alternância. Manter a última origem válida por interação, inclusive quando o disparador desaparecer no redimensionamento.

- **Movimento C01.** O painel usa os tokens existentes para duração e curva sem animar o manuscrito, seus ancestrais ou a paginação. Preservar o trecho visível e reverter do ponto atual em acionamentos sucessivos. Com movimento reduzido, mudar de estado imediatamente. Foco e interação independem do fim da animação.
- **Espaço.** Códice com 340 px iniciais, ajustável entre 320 e 384 px. Limitar ao espaço da janela descontando menu, divisórias e Capítulos. Se sobrarem pelo menos 560 px úteis para o editor, manter acoplado; abaixo disso, sobrepor apenas o painel solicitado e tornar a área coberta inerte (`inert`). Manter o mesmo nó editável durante abertura, fechamento e redimensionamento.
- **Retorno.** Escape atua na camada com foco (diálogo interno → voltar da ficha para resultados → limpar busca → fechar painel → restaurar origem). Atalhos do editor são ignorados quando o foco está dentro do painel ou de campos de entrada. No modo foco, recolher laterais e preservar consulta explícita pelo cabeçalho de foco, atalho (`Mod+Shift+K`) ou seleção de texto.

## Consumo do C03 v2

Use o escopo solicitado como entrada de IPC e preserve-o na URL. `resolveCodexScope` retorna o proprietário efetivo, a proveniência disponível e `is_archived`. Após mudanças de `books`, `series`, `universes`, perfil ou restauração, invalide o escopo e o conteúdo. Consulte a série independente vazia e o universo compartilhado em [universeFixtures.ts](../../../src/tests/e2e/universeFixtures.ts).

| Família | Tipos iniciais | Capacidades iniciais |
| --- | --- | --- |
| `character` | Personagem | Ponto de vista |
| `location` | Lugar | Cenário |
| `lore` | Organização, povo ou espécie, cultura, religião, idioma, objeto, sistema de magia, tecnologia e conceito | Nenhuma das duas |

Use `entity_type_id` e `family` para compatibilidade de modelos na fase 14. Nas fases 16, 17, 18 e 20, use `can_be_pov` e `can_be_location` quando o papel narrativo depender dessas capacidades. Use `usage_count` para o impacto da remoção de tipo no perfil inteiro. O contrato de modelo copia estrutura. O modelo padrão de um tipo pertence à mesma família.

## Rotas e navegação

| Entrada | Destino e retorno |
|---|---|
| `/codex` | Sem contexto redireciona à Biblioteca. O projeto abre com `bookId`, `seriesId` ou `universeId` e `view=overview`. Links contextualizados com `kind` mantêm o catálogo. `?view=entries&kind=all` abre Todos |
| `/codex/sheet`, `/codex/editor` | Manter IDs e parâmetros existentes. Retornar à ficha e depois ao filtro, lista e item usados |
| `/codex/new`, `/codex/relations`, `/codex/atlas`, `/codex/plots` | Novas entradas propostas para criação, relações, mapas e tramas. Aceitar contexto válido e preservar origem. Modelos em `/codex?view=templates` |
| `/codex/timeline` | Aceita um projeto explícito. Acesso direto sem projeto exibe orientação para escolher o contexto pela Biblioteca |
| `/books/view` | Manter `bookId` e alias legado `id`. Capítulos, Tramas e Linha do tempo visíveis localmente. Tramas e cronologia abrem a mesma implementação do Códice com origem da obra |
| `/books/editor`, `/books/versions` | Preservar `bookId`, `chapterId`, `versionId` e navegação protegida. Não colocar texto ou rascunhos na URL |
| `/books/new`, `/books/settings`, Biblioteca | Abrir estúdio de capa em área local com retorno ao formulário intacto. Livro novo ainda não exige ID definitivo |

Aceitar exatamente um entre `bookId`, `seriesId` e `universeId` como escopo do projeto. Abrir a lateral não altera a rota. A expansão preserva a origem. Quando a origem for livro de um universo, resolver internamente. Guardar origem de navegação em estado validado e usar fallback seguro quando a página for aberta diretamente. Sinalizar claramente quando uma ação altera dados compartilhados por várias obras.

## Migrações e recuperação

- Inventariar esquema efetivo, índices, limites, referências e backups antes do primeiro SQL. Reservar migrações inéditas em [migrations](../../../src-tauri/migrations/). Não editar migração aplicada. Atualizar DTOs, serviços, comandos, registro, clientes, fixtures, invalidação de recursos e documentação na mesma entrega.
- Preservar `character`, `location`, `lore` como famílias compatíveis. As tabelas atuais de entidades e modelos restringem `kind`. Preferir cadastro de tipos com ID próprio e vínculo aditivo à família, inclusive em modelos. Registros antigos sem tipo especializado continuam válidos. Filtros novos usam ID de tipo e elegibilidade para POV/local, nunca rótulos traduzidos.
- Propor tabelas por necessidade. Grupos previstos incluem tipos e aliases, rascunhos, relações e progressões, calendários e mapas, tramas e associações, projetos de capa e marcadores. Usar índices por perfil, contexto, ID e ordem. Dados derivados devem ser reconstruíveis. Não introduzir tabelas sem consumidor.
- Importar arquivos em área temporária gerenciada. Validar integridade e limites antes de confirmar. Definir compensação para falha entre filesystem e banco, limpeza de temporários e recuperação após interrupção. Incluir ativos originais e receitas necessárias no pacote `.mbwbackup`. Regenerar miniaturas descartáveis. Verificar hash, manifesto, restauração legada e backup de emergência.
- Validar antes e depois em base vazia e em cópia **sintética** anterior ao ciclo. Conferir contagens, IDs, referências, versões, ordens e integridade SQLite. Em falha interromper ativação e preservar base existente. Testar restauração em perfil isolado. Não assumir downgrade automático de esquema.

## Massa sintética comum

| Conjunto | Dados mínimos | O que revela |
|---|---|---|
| Mundo | Universo Aurora, volumes V1 e V2, obra avulsa, universo vazio, contexto arquivado e segundo perfil | Escopo, promoção, desassociação e isolamento |
| Pessoas e lugares | Irene Duarte, alias Irene, uma homônima, Amélia, Ilha, organização e item. Uma relação familiar, outra dirigida e um vínculo indireto | Ambiguidade, papéis e referências inversas |
| Narrativa | Prólogo, 60 capítulos, epílogo, dois títulos iguais em obras diferentes, capítulo com 96 parágrafos repetidos e acentos, revisão pendente e três versões | IDs, ordem, seleção, histórico e restauração |
| Planejamento | Duas tramas com capítulo comum, evento sem data, evento anterior ao ano inicial, dois eventos simultâneos, mapa e submapa | Várias ordens, cronologia e coordenadas |
| Imagens | 0, 1, 2, 3, 12 e 64 imagens, formatos mistos, arquivo inválido, baixa resolução, duas capas com formatos distintos | Proporção, memória, falha e descarte |

Usar fábricas determinísticas com IDs estáveis em vez de copiar dados entre testes. Reaproveitar `src/tests/e2e/universeFixtures.ts` e `src/tests/fixtures/book.ts` quando compatíveis. Provedores mantêm fixtures específicas. Codex coordena extensões do conjunto comum.
