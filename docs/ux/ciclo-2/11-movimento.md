# Fase 11 · Movimento global e feedback de interação

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 1 |
| Branch proposta | `feature/ux-11-motion` |
| Requisitos | R01, R05 |
| Depende de | Inventário da rodada 0. Oferece C01 para todas as equipes |
| Reserva e pontos de entrada | `src/components/shared/interactions.css`, `src/styles/globals.css`, `src/components/ui/`, estilos locais livres e testes visuais. Respeitar os TSX da fase 12 |
| Impeccable | `shape` → `animate`, `adapt`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Reconhecer imediatamente o que pode ser acionado sem desviar a atenção do texto. Cobertura integral de todas as rotas e estados. Conservar cores e geometria da moldura global.

## Lotes

**11.1 · Inventário reproduzível.** Enumerar o roteador e os componentes alcançados por cada jornada. Começar com as 17 rotas nomeadas de entrada, autenticação, início, biblioteca, configurações, preparação, livro, editor, versões e Códice. Recontar no checkout atual. A varredura inicial de 184 arquivos com controles foi uma estimativa, não um denominador de cobertura. Incluir botões, links, controles estilizados, itens com role, summaries, seletores, ícones, portais, menus, popovers, diálogos, estados de erro, cabeçalho e lateral.

Para cada alvo registrar rota, pré-condição, componente, seletor ou nome acessível, variante, evidência de hover, foco, pressão, desativação e redução de movimento. Deduplicar instâncias de uma mesma variante, sem omitir estados. Separar alvos legítimos de elementos puramente informativos. Reexecutar o inventário a cada nova fase.

**11.2 · Gramática de movimento.** Partir de 120 ms para controles, 180 ms para capas e 200 ms para diálogos já presentes. Usar transições interrompíveis e explícitas. Não aplicar `transition-all`. Um único gesto predominante por ação.

| Família | Resposta |
|---|---|
| Primária, secundária e transparente | Elevação óptica com sombra, contorno progressivo ou superfície suave, respectivamente |
| Link editorial e navegação | Sublinhado progressivo ou pequeno deslocamento do ícone na direção da ação |
| Ícone, voltar, expandir, alternar | Movimento coerente com a função. Retorno inverte a direção. Estado persistente continua distinguível |
| Perigo | Contraste semântico e pressão discreta, sem tremor ou celebração |
| Capas, capítulos e fichas | Sombra da capa, realce do título e da alça, ou aproximação interna do retrato |
| Listas, abas e filtros | Superfície e marcador de seleção. Ações continuam disponíveis por foco e toque |
| Miniatura, menu e diálogo | Aproximação dentro do recorte ou entrada breve do painel. Sem cascata por item |

**11.3 · Implementação por famílias.** Primeiro primitivas e moldura. Depois Biblioteca, Início e Códice. Por fim editor, preparação, configurações e estados raros. Em cartões aninhados evitar animação dupla. Nunca aplicar transformações ao ancestral do cursor, do texto paginado ou da área de arraste. Guardar movimentos de ponteiro em `hover: hover`. Com movimento reduzido usar estados imediatos equivalentes.

**11.4 · Auditoria.** Comparar estilos computados, retângulos, foco e capturas antes, durante e depois. Validar saída rápida do ponteiro, repetição, teclado e desativado. Suprimir hover concorrente durante drag. Identificar interações controladas pelo sistema operacional separadamente.

## Aceite

- [ ] Validar o deslizamento do Códice à esquerda, reversão no meio do gesto e movimento reduzido conforme C10, sem deslocar o cursor de escrita.

- [ ] Cada controle acionável gerenciado pelo app possui variante explícita ou herdada com evidência. Nenhum alvo habilitado sem resposta.
- [ ] Sem alteração de tamanho, rolagem acidental, deslocamento de vizinhos ou espera para salvar e navegar.
- [ ] Menu, perfil, janela, seleção e ponto de escrita continuam funcionais. Ambos os temas e redução de movimento verificados.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `interactionCoverage.spec.ts` e matriz de variantes por rota, incluindo ações reveladas e controles criados após a fase.
- **Entregar:** C01, matriz inicial, capturas representativas, divergências justificadas e lista de atributos para o Codex aplicar nos cartões reservados.

```bash
npx playwright test uiHover uiMotion uiSidebar titlebar uiVisual uiStates workspaceChrome --project chromium --project firefox
```
