# Contratos de produto, dados e integração

[Índice](README.md) · [Coordenação](coordenacao.md) · [Regras editoriais](../../BUSINESS_RULES.md) · [Dados do Códice](../../codex-data.md)

## Invariantes

1. **Offline e propriedade.** O perfil local é o limite externo. Sempre validar o perfil, o objeto e o escopo no serviço nativo, mesmo com IDs vindos da interface. Um livro avulso usa seu Códice. Um livro associado consulta o universo resolvido. Preservar o livro de origem para retorno, manuscrito, POV e aparições.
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
| C03 · Escopo e tipos | 13 → 14–18, 20 | Perfil + exatamente um contexto de livro ou universo. Resolver escopo efetivo, livro de origem, arquivo, tipos e capacidades. Todos é filtro, nunca tipo persistido |
| C04 · Ficha | 14 → 15, 16, 20 | Rascunho identificado, versão do modelo, identidade, campos, referências, documentos e IDs de ativos preparados. Conclusão idempotente devolve a ficha completa ou erros por campo |
| C05 · Ativos | 19 + Codex → 14, 15, 17 | Importação validada, original, dimensões, miniatura, tipo, proprietário e referências. Sem caminhos arbitrários. Não apagar original compartilhado |
| C06 · Consulta contextual | 16 → 17, 18, 20, 21 | Ficha + origem + ponto narrativo ou instante histórico. Retornar estado vigente, proveniência, mudanças conhecidas, referências e sugestões separadas |
| C07 · Tempo e espaço | 17 → 18, 20 | Evento, intervalo opcional, calendário, faixa, entidades, capítulo e marcador. Ordem manual preservada quando faltar data |
| C08 · Tramas | 18 → livro, Códice, editor | Associação trama–capítulo, posição local, ato, estágio e versão da ordem. Separar mover, incluir, desvincular e editar estágio |
| C09 · Capa | 19 → Biblioteca, Início, livro, exportação | Projeto com revisão, formato, ativos e camadas. Render confirmado atualiza miniatura e arte final. Cancelar mantém versão anterior |
| C10 · Editor | 20 → 21 | Painel ativo, gatilho, seleção orientada, capítulo, revisão, modo, zoom e âncora visível. Restaurar apenas se ainda válido |
| C11 · Operação em lote | 21 → 22 | Proposta com escopo, ocorrências, capítulos e revisões. Confirmar em transação ou retornar conflito sem alteração parcial |

## Rotas e navegação

| Entrada | Destino e retorno |
|---|---|
| `/codex` | Visão geral com seletor de contexto. `?view=entries&kind=all` abre Todos. Links antigos com `kind` continuam abrindo o catálogo. Preservar ação Nova ficha e atalho para enciclopédia na primeira tela |
| `/codex/sheet`, `/codex/editor` | Manter IDs e parâmetros existentes. Retornar à ficha e depois ao filtro, lista e item usados |
| `/codex/new`, `/codex/relations`, `/codex/atlas`, `/codex/plots` | Novas entradas propostas para criação, relações, mapas e tramas. Aceitar contexto válido e preservar origem. Modelos em `/codex?view=templates` |
| `/codex/timeline` | Manter URL compatível. Sem livro selecionado permitir universo existente ou escolha de contexto |
| `/books/view` | Manter `bookId` e alias legado `id`. Capítulos, Tramas e Linha do tempo visíveis localmente. Tramas e cronologia abrem a mesma implementação do Códice com origem da obra |
| `/books/editor`, `/books/versions` | Preservar `bookId`, `chapterId`, `versionId` e navegação protegida. Não colocar texto ou rascunhos na URL |
| `/books/new`, `/books/settings`, Biblioteca | Abrir estúdio de capa em área local com retorno ao formulário intacto. Livro novo ainda não exige ID definitivo |

Não aceitar `bookId` e `universeId` concorrentes como escopo. Quando a origem for livro de um universo, resolver internamente. Guardar origem de navegação em estado validado e usar fallback seguro quando a página for aberta diretamente. Sinalizar claramente quando uma ação altera dados compartilhados por várias obras.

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
