# Fase 13 · Central de mundo e enciclopédia

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 2 |
| Branch proposta | `feature/worldbuilding-13-hub` |
| Requisitos | R02, R03, R04, R07 |
| Depende de | C01 e C02. Reserva de migrações anterior à fase 19 |
| Reserva e pontos de entrada | Hub, catálogo, filtros e navegação em `src/components/codex/`, `useCodexHub`, `codexHub`, tipos, recursos, rotas e serviço de escopo. Não editar a galeria |
| Impeccable | `shape` → `layout`, `distill`, `onboard`, `adapt` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Entrar no Códice e reconhecer qual mundo está ativo, onde criar uma ficha e como consultar tudo o que pertence àquele contexto. Um escritor pode começar pelo universo antes de redigir o primeiro livro.

A [evolução 13B](13b-codice-contextual.md) define o acesso atual pelo menu. Os lotes abaixo descrevem o ambiente expandido.

## Lotes

**13.1 · Tipos extensíveis.** Criar o registro descrito em C03. Copiar estrutura de modelos sem conteúdo pessoal. Tipos iniciais incluem personagens, lugares, organizações, povos e espécies, culturas, religiões, idiomas, objetos, sistemas de magia, tecnologias e conceitos. Tipos personalizados têm nome, ícone, família, capacidades e modelo padrão. Bloquear remoção de tipo em uso sem remapeamento explícito. Manter presets protegidos e compatibilidade dos filtros legados.

**13.2 · Visão geral.** Abertura expandida com seletor de livro, série ou universo e ação Nova ficha. Oferecer criação de universo vazio pelo fluxo de domínio existente. Mostrar recentes, favoritos, fichas frequentes, livros vinculados, últimos acontecimentos, tramas e pendências de continuidade. Os blocos dependentes de 16–18 entram com seus provedores. Nunca mostrar métricas simuladas ou atalhos sem destino. No vazio, explicar a primeira ação e o escopo que será criado.

**13.3 · Navegação local.** Visão geral, Enciclopédia, Relações, Linha do tempo, Tramas, Atlas e Modelos. Preservar moldura. Expor cronologia existente imediatamente. Em largura pequena manter seção atual, contexto e comando principal reconhecíveis. Os filtros por tipo ficam dentro da enciclopédia. Reutilizar grade A e lista B. Trocar larguras fixas por decisões baseadas na área disponível, sem reservar coluna oculta.

**13.4 · Todos.** Padrão da enciclopédia e da pesquisa geral. Mostrar uma vez cada ficha concluída, com tipo visível, contagem consistente, ordenação estável por ID em empates e filtros combináveis de tipo, tags, estado e favorito. Pesquisar com normalização de acentos. Persistir vista e filtros por contexto. Ao criar em Todos, solicitar tipo. Em tipo específico, pré-selecioná-lo. Rascunhos em área própria. Em arquivo permitir consulta sem botões mutáveis.

**13.5 · Compatibilidade.** Testar associação de avulso a universo e desassociação, aliases de rota, favoritos e retorno por histórico. Revalidar caches e seleção quando o contexto deixar de existir. Não saltar silenciosamente de escopo inválido para outro mundo.

## Aceite

- [ ] Duas obras de Aurora compartilham o catálogo. A avulsa, o segundo perfil e os arquivados respeitam isolamento e permissões.
- [ ] Todos reúne tipos antigos e personalizados. Ida e volta da ficha mantêm vista, filtro e posição.
- [ ] Um universo sem livros pode receber fichas. Busca vazia, falha recuperável e catálogo grande têm estados distintos.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `worldHub.spec.ts`, testes Rust de promoção e tipos e Vitest dos filtros e URLs.
- **Entregar:** C03, matriz de tipos, rotas, família de origem, capacidades, fixture do universo vazio e instruções de consumo para 14, 16 e 20.

```bash
npx playwright test codexCatalog adaptiveCatalog codex libraryUniverses panelWorkspaces historyNavigation --project chromium --project firefox
```
