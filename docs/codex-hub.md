# Hub do Códice

O acesso principal ao Códice fica permanentemente na barra lateral (`Início` → `Biblioteca` → `Códice`, acima dos livros recentes recolhíveis). Sem projeto aberto, o botão usa `aria-disabled="true"` e exibe a explicação por mouse, teclado e toque. Com universo, série ou livro aberto, o clique alterna o painel contextual à direita sem abandonar a tela atual ou desmontar o editor. O botão de expansão abre o ambiente completo mantendo o projeto, a busca ou a ficha na URL. O caminho `/codex` sem contexto redireciona à Biblioteca; endereços de fichas e cronologias com contexto continuam válidos.

O ambiente expandido reúne barra superior compacta (`Voltar ao capítulo`/`Voltar ao projeto`, título `Códice` e seletor de contexto) e navegação lateral em quatro seções: **Visão geral**, **Enciclopédia**, **Linha do tempo** e **Personalização**. Seções futuras (`Relações`, Fase 16; `Cronologia` visual, Fase 17) só serão exibidas quando implementadas.

A Visão geral prioriza busca, fichas relacionadas ao trabalho atual, recentes, favoritas, acontecimentos em ordem narrativa e obras vinculadas. A Enciclopédia alterna grade de retratos e lista, com busca sem distinção de acentos, filtros por tipo, status, tag e favoritos. O Códice mantém as preferências por contexto durante a sessão. Os endereços aceitam `bookId`, `seriesId` ou `universeId`, além do parâmetro `kind` para o tipo selecionado. Consulte as regras de compartilhamento no [motor de dados](codex-data.md).

A Linha do tempo mantém eras ficcionais livres, lista com prévia e filtros por obra, personagem, era e texto. A ordem só muda após confirmação da gravação e os filtros suspendem a reordenação. **Personalização** separa a prévia de categorias e campos das regras de tipos de ficha. Os tipos personalizados podem ter um modelo padrão da mesma família e seu remapeamento considera as fichas de todo o perfil.

## Criação e consulta

**Nova ficha** abre um modal para o tipo da aba atual, com nome e modelo. Os presets iniciais são instalados pelo motor de dados; modelos personalizados do mesmo tipo também aparecem no seletor. Cada criação recebe novos IDs e a estrutura do modelo escolhido.

O modal mantém valores quando uma operação falha, impede envios simultâneos e permanece aberto durante a gravação. Escape, cancelamento, foco inicial, contenção de Tab e restauração de foco seguem o componente Modal existente.

Após criar, a listagem é atualizada e abre a [ficha visual](codex-sheet.md) em `/codex/sheet`, com identidade, galeria e categorias/campos do modelo. A mesma ficha pode ser aberta pela lista compacta, que exibe sua imagem principal quando disponível. Um layout compartilhado preserva a lista, a busca e a rolagem ao alternar fichas; a ficha ocupa o painel principal. Contextos arquivados não permitem criar fichas, mas continuam permitindo consultar as existentes.

Links, abas e o seletor de contexto pedem confirmação quando há alterações pendentes na identidade ou nos campos. Em janelas estreitas, “Ver fichas” alterna entre o navegador e o conteúdo sem desmontar o rascunho. O corpo da ficha se adapta à largura do painel.

A ficha visual e a galeria estão disponíveis desde o Dia 6. A edição de categorias/campos e modelos é descrita em [Abas customizáveis e campos dinâmicos](codex-tabs.md).

## Revisão visual de 27/10/2026

A composição de lista permanente descrita acima foi substituída por catálogo em grade/lista, com “Suas fichas (x)” e o card “Nova ficha” na primeira posição. Filtros ficam na lateral; os cards mostram imagem, nome, papel, resumo e status. Criar não entra na contagem. O nome da ficha aberta assume o cabeçalho principal e o navegador compacto só aparece por “Ver fichas”, inclusive em janelas amplas. Fechar o navegador preserva o rascunho. Voltar ao catálogo restaura busca, exibição e rolagem durante a sessão. A escolha e as referências estão em [Frontend Design](frontend-design.md).

## Implementação e validação

- Rota estática: `src/app/(workspace)/codex/page.tsx`, composta com Suspense.
- Componentes: `src/components/codex/`, todos abaixo de 70 linhas.
- Comportamento: `useCodexHub`, `useCodexCreate`, `useCodexTabs` e os hooks de dados do Dia 4.
- Cache de resolução de escopo com invalidação para mudanças em livros, séries, universos, perfil e restauração.
- Testes de navegador: `src/tests/e2e/codex.spec.ts`, incluindo fluxos reais de persistência web e falhas simuladas de IPC, nos temas claro/escuro e em largura reduzida.

Os imports CSS locais restantes de `globals.css` foram movidos para imports diretos no layout, evitando a resolução incorreta de caminhos pelo Tailwind/Turbopack. O build estático final foi validado com Turbopack.
