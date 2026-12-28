# 0003 · Códice por projeto e acervo compartilhado

Aceito em 27/12/2026.

O projeto aberto determina o caminho de navegação. O acervo efetivo determina a leitura e a gravação. A Biblioteca mantém o acesso a Manuscrito e Códice no mesmo livro e oferece Códice também em universos e séries.

Universos ativos têm prioridade sobre séries ativas e livros avulsos. A migração reúne fichas e eventos dos volumes existentes preservando IDs, proveniência e os vínculos de capítulos. Promoções futuras integram a transação de vínculo. Ao sair, a obra começa a usar o acervo do novo contexto e o material compartilhado permanece no proprietário anterior. Antes de mudar um vínculo com conteúdo, a interface mostra a origem, o destino e as quantidades afetadas.

SQLite é a fonte de verdade do desktop. O espelho de navegador serve aos testes com dados sintéticos. Backups legados passam pelo migrador SQLx em staging. A interface usa o mesmo IPC tipado para os três escopos.

Veja [o contrato de dados](../codex-data.md) e [C03](../ux/ciclo-2/contratos.md).
