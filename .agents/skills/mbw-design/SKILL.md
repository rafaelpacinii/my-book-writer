---
name: mbw-design
description: "Planejar ou auditar UX desktop, identidade editorial e consistência entre páginas do My Book Writer. Usar para propostas, análise visual e revisão de fluxos. Para implementação React, combinar com mbw-frontend."
---

# Design editorial do My Book Writer

Leia [produto](../../../PRODUCT.md), [identidade](../../../DESIGN.md) e a decisão
da área em [frontend-design](../../../docs/frontend-design.md). Preserve menu global
e barra superior. Diferencie esses elementos dos filtros e comandos locais.
Uma auditoria ou proposta termina antes de alterar a aplicação.

## Escolha a comparação pela tarefa

| Tarefa | Comparar | Verificar |
|---|---|---|
| Retomar | Início → Livro → Editor | Destino prometido, capítulo e retorno |
| Encontrar | Biblioteca, Universo, Série e Códice | Contagem, busca, criação, grade/lista, posição após voltar |
| Organizar | Capítulos, Trama e Linha do Tempo | Origem, contexto, reordenação e caminho de volta |
| Consultar | Ficha, consulta rápida e documento | Foco, Escape, seleção e rascunho preservado |
| Escrever | Editor de capítulos e do Códice | Largura de leitura, atalhos, salvamento e histórico |
| Revisar | Revisão, versões e comparação | Alvo da ação, confirmação e recuperação de erro |
| Preparar | Novo livro, configurações, páginas iniciais, prévia e exportação | Campos comuns, resumo e saída real |

## Avaliar e decidir

1. Identifique a ação principal, a entrada e o destino esperado. Compare uma página
   relacionada com a mesma janela e o mesmo conjunto de dados sintéticos.
2. Com Impeccable disponível, use critique para hierarquia, audit para acessibilidade
   ou shape para planejar. Trate as sugestões como hipóteses de refinamento.
   Não substitua a identidade, regenere os contratos ou instale hooks automaticamente.
3. Em revisão interativa, use Playwright CLI ou a suíte existente. Comece em 800 × 600
   e 1440 × 900, inclua 1920 × 1080 para áreas fluidas. Confira ambos os temas, menu
   expandido e compacto, teclado e movimento reduzido conforme o escopo.
   Exercite carregamento, vazio, busca sem resultados, dados e falha com nova tentativa.
4. Em catálogos com um resultado, registre se o usuário identifica esse item sem
   rolar. Na consulta rápida, verifique o foco após abrir por Mais, pesquisar e sair.
   São casos da auditoria, sem presumir que a versão atual já os resolve.
5. Relate evidência, impacto no escritor, prioridade e critério de aceite por achado.
   Separe observação de hipótese e indique limites de validação nativa.
   Justifique divergências entre telas pelo trabalho realizado.

Para nova direção ou tela, siga o processo de referências e escolha já definido em
[regras frontend](../../../src/AGENTS.md). Reaproveite decisões aprovadas no escopo.
Se houver pedido de implementação, use [mbw-frontend](../mbw-frontend/SKILL.md)
e os [critérios de qualidade](../../../docs/ui-quality.md).
