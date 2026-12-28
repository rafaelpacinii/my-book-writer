# Fase 13B · Códice contextual e retomada da escrita

[Índice](README.md) · [C03 e C10](contratos.md) · [Painéis do editor](20-paineis.md) · [Validação](22-validacao.md)

**Em andamento · Antigravity · R01, R02, R03, R04, R05, R08 e R10.** Continuação da fase 13 antes da 14. “Fase 13.1” em artefatos anteriores identifica esta evolução. O lote 13.1 da ficha original continua dedicado aos tipos extensíveis. Manter nomes de migrações, capturas e entregas existentes.

## O que muda para quem escreve

O botão Códice fica abaixo de Biblioteca. A consulta desliza da esquerda, junto ao menu. No editor, Capítulos passa para a direita. O texto permanece no centro.

```text
 Menu         Consulta à esquerda    Manuscrito         Painel à direita
 Início       Códice de Aurora       Capítulo 12        Capítulos | Revisão | Histórico
 Biblioteca   [Buscar em Aurora]     A travessia        11. A partida
 Códice       Neste capítulo                            12. A travessia
              Helena · Arthur        Helena cruzou…     13. O retorno
```

**Decisão de produto:** posição do Códice e dos capítulos, abertura deslizante e preservação do projeto. **Proposta para comparar:** Revisão e Histórico ocupam o mesmo espaço de Capítulos, uma vista por vez. A [fase 20](20-paineis.md) detalha como abrir, alternar e voltar.

## Lotes

**13B.1 · Contexto.** Consumir C03 v3. Resolver projeto aberto, proprietário e abrangência no perfil ativo. O capítulo orienta a consulta e o ponto narrativo. Preservar IDs e proveniência. Revalidar associações após transferências e restauração. Cobrir série independente, universo sem livros e acervo arquivado. Manter IPC tipado, migrações aditivas e backup compatível.

**13B.2 · Retomada.** Início e Biblioteca oferecem “Continuar escrevendo” para o último capítulo válido, com posição restaurada. Sem capítulo, oferecer criar o primeiro. Se foi removido, abrir o manuscrito com explicação. Destacar a retomada também a 800 × 600. Em acervo preenchido, mover “Adicionar” para o cabeçalho. Preservar capas, lista, filtros, organização e arraste.

**13B.3 · Acesso.** Fixar Códice abaixo de Biblioteca no menu aberto e compacto. Livros recentes rolam em região própria abaixo dos controles principais. No Início, Biblioteca raiz e Configurações, mostrar o botão com `aria-disabled`, foco acessível e descrição por hover, teclado ou toque. Texto: “Abra um universo, uma série ou um livro na Biblioteca para acessar o Códice.” Impedir abertura por clique e atalho. Validar o projeto atual, inclusive vazio, sem reutilizar o último livro. Limpar contexto ao sair ou mudar de perfil.

**13B.4 · Consulta à esquerda.** Usar botão com `aria-expanded` e `aria-controls`, independente do link de página atual. O mesmo botão abre e recolhe. Remover acessos duplicados onde o menu estiver visível. Manter comando no modo foco e acesso direto com menu oculto. Ao sair do menu sobreposto, devolver controle à superfície antes de abrir a consulta. Seguir [C10](contratos.md) para animação, foco e dimensões. Transferir Capítulos para a direita nesta entrega, incluindo alça, recolhimento e ordem por teclado. Adaptar as entradas existentes de Revisão e Histórico ao mesmo espaço já na transição.

**13B.5 · Abrangência.** Mostrar a hierarquia disponível no mesmo acervo, com contagens distintas, nome do recorte atual e opção de voltar ao automático. Permitir consultar outro volume sem navegar para ele. A escolha manual dura enquanto o projeto for o mesmo. Trocar o recorte preserva o livro de destino de ações como vincular ao capítulo. Identificar esse destino antes de confirmar.

**13B.6 · Busca.** Começar em Todos. Priorizar capítulo, recorte selecionado e restante do acervo, com identificação da origem. Deduplicar por ID, preservar homônimos e filtros explícitos. Normalizar acentos e caixa. Priorizar nome exato e prefixo antes de papel, resumo, tags, tipo e texto pesquisável. Sem consulta, destacar vínculos, favoritos e consultas recentes sem repetição. Separar ausência de resultados, erro recuperável e acervo vazio.

**13B.7 · Ficha rápida.** Exibir identidade, retrato opcional, resumo, campos preenchidos, referências e vínculos. Permitir cadastro por nome e tipo, resumo opcional, associação à obra e vínculo opcional ao capítulo. Alertar sobre homônimos. Salvar atomicamente e preservar entrada em falha. O caminho rápido cria uma ficha mínima consultável. A conclusão do modelo completo segue [C04](14-fichas.md).

**13B.8 · Expandir e voltar.** Abrir a seção correspondente ao conteúdo atual da lateral, preservando projeto, filtros, ficha, item e rolagem. Sem seleção ou busca, abrir Visão geral. No ambiente expandido, o botão do menu retorna à origem validada. Guardar a sessão do editor e proteger alterações pendentes. Na Visão geral priorizar busca, contexto, consultas, favoritos e acontecimentos antes das capas. Na Enciclopédia preservar grade e lista, reduzir barras e abrir prévia sem perder resultados.

**13B.9 · Personalização.** Reunir modelos e tipos em Personalização. Preservar links antigos e oferecer opções de criação compreensíveis antes de expor configurações. Manter cronologia em lista e prévia. Ativar relações, cronologia interativa e tramas conforme os provedores de 16–18.

**13B.10 · Comparação e entrega.** Atualizar as propostas A (compacta) e B (editorial) com a mesma distribuição esquerda/centro/direita. Reaproveitar as referências de [consulta no Novelcrafter](https://www.novelcrafter.com/courses/ultimate-beginners-guide/setting-up-the-codex) e [organização de abas no Obsidian](https://obsidian.md/help/tabs). Aplicar Impeccable conforme o [acordo](coordenacao.md). Comparar claro e escuro em 800 × 600 e 1440 × 900. Incluir botão indisponível, menu compacto, contexto, busca, ficha, criação, expansão, foco e as três vistas direitas. Registrar abertura, interrupção e movimento reduzido em vídeo ou sequência de quadros. Capturas com os lados antigos são históricas. Aguardar escolha visual para a implementação dependente e continuar dados e testes independentes.

## Primeira prova e aceite

- [ ] Retomar Volume II, abrir o Códice à esquerda, ver Capítulos à direita em janela ampla, consultar uma ficha do Volume I, fechar e digitar na mesma seleção do Volume II.
- [ ] Repetir em janela estreita e modo foco. Trocar abrangência sem gravação editorial, mudança de rota ou perda de posição. Diferenciar consulta registrada de alteração da ficha.
- [ ] Com o Códice aberto, alternar as vistas direitas, redimensionar e recuperar comentário, versão em preparo e posição da lista. Verificar J9–J15.
- [ ] Executar verificações de escopo, Chromium, Firefox e desktop com dados sintéticos. Registrar evidência separada por ambiente e pendências para 14, 20 e 21.
