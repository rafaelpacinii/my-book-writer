# Fase 9 · Criação, configurações e preparação do livro

[Plano e critérios comuns](README.md) · Antigravity · Branch inicial sugerida `feature/ux-09-formularios`

**Objetivo** — ao mudar uma opção, o escritor deve saber se ela afeta o dispositivo, o perfil, uma obra ou apenas a saída que está preparando. Preservar todos os parâmetros e formatos existentes. Dividir os lotes abaixo em PRs revisáveis, começando pelo inventário de formulários.

## Fronteiras

A [Fase 6](06-livro.md) controla os pontos de entrada no detalhe da obra. A [8](08-escrita.md) controla o editor, incluindo o modal de preferências que vive nele. Antes de alterar controles compartilhados, combinar propriedades, foco, dimensões e semântica com o coordenador. Os diálogos de criação em Biblioteca são uma exceção delimitada que depende da integração da Fase 4. Preservar o catálogo e os seletores de visualização.

## Lotes e entregas

| Lote | Entradas e arquivos em `src/components/` | Implementação e cenário de aceite |
| --- | --- | --- |
| 9.1 · Perfil | `/`, `/auth`, `entry/`, `auth/` | Conferir o caminho realmente exibido na primeira abertura e no retorno. Manter criação de perfil offline, nome e ações atuais. Distinguir identidade do escritor de autoria de uma obra. Reabrir sem exigir rede |
| 9.2 · Criação | `/books/new`, `books/new/`, `library/SeriesDialog.tsx` e `UniverseDialog.tsx` | Harmonizar ordem de identificação, vínculos e detalhes, com validação junto ao campo. Testar obra avulsa, série e universo, cancelar e repetir após falha sem duplicar |
| 9.3 · Obra | `/books/settings`, `books/settings/` | Alinhar campos comuns com criação. Separar identificação, formato, fonte, meta e exclusão. Exibir alterações pendentes e confirmação ao sair. Validar que a segunda obra não muda |
| 9.4 · Aplicativo | `/settings`, `settings/` | Conservar backup, estatísticas, preferências de salvamento e atalhos. Localizar os consumidores reais de tema e meta antes de editar. Preservar a entrada atual, inclusive quando estiver fora desta rota |
| 9.5 · Páginas iniciais | `/books/front-matter`, `books/frontMatter/` | Agrupar falsa folha de rosto, folha de rosto, créditos, dedicatória, epígrafe e sumário conforme seções existentes. Manter resumo, inclusão e conteúdo editado ao alternar. Conferir resultado na prévia |
| 9.6 · Prévia e exportação | `/books/preview`, `/books/export`, `books/preview/`, `books/export/` | Identificar obra e formato, destacar pendências corrigíveis, separar revisão e geração. Preservar opções e mensagens específicas de PDF, EPUB e DOCX. Testar saída válida, cancelada, indisponível e com falha |

### Padrão dos formulários

1. Inventariar por campo rótulo, valor inicial, obrigatório, ajuda, dependências, escopo, ação que grava e tratamento de erro. Comparar Novo livro e Configurações do livro com dados idênticos. Apresentar alternativas de agrupamento antes de mudar a direção.
2. Em 800 × 600, priorizar uma coluna, rótulos acima dos campos e ações alcançáveis com teclado. Evitar rodapé que cubra o último campo. Em janela larga, aproximar campos realmente relacionados e usar uma coluna de resumo quando houver informação útil. Manter a ordem de Tab.
3. Mostrar erros junto da origem e direcionar o foco ao primeiro inválido no envio. Preservar entradas e impedir envios repetidos enquanto ocupado. Diferenciar salvar explicitamente de aplicar de imediato. Cancelar uma seleção de arquivo deve devolver o foco.
4. Separar operações destrutivas do fluxo comum. Informar o objeto e a consequência antes de confirmar. No teste de restauração utilizar somente ambiente isolado e cópias fictícias. Preservar a validação, o backup de emergência e o suporte legado definidos em [BR-012](../BUSINESS_RULES.md).
5. Conferir [BR-010 e BR-011](../BUSINESS_RULES.md) e [auditoria de saída](../export-audit.md). A indisponibilidade de Chromium para PDF não deve bloquear EPUB ou DOCX. Distinguir prévia web, geração nativa, leitura do arquivo e fidelidade em leitores externos.

## Aceite e testes

- [ ] Concluir cada lote com teclado nos dois temas, erro, nova tentativa e reabertura. Verificar título extenso, acentos, campos opcionais vazios e foco após fechar diálogos.
- [ ] Em duas obras, alternar contexto e conferir persistência independente de autoria, metas, tipografia e páginas iniciais. Preferências locais permanecem no alcance atual.
- [ ] Gerar, com perfil descartável, exemplos nativos de cada formato suportado e confrontar ordem, títulos, páginas iniciais e capítulos com os dados de origem. Listar leitores e plataformas efetivamente testados.
- [ ] Anexar a matriz de campos e as comparações antes/depois por lote. Reportar limitações nativas e de leitores à [Fase 10](10-validacao.md). Adicionar testes específicos para descobertas fora das suítes existentes.

```bash
npx playwright test uiVisual uiAppearance uiStates bookSettings bookSections libraryUniverses
npx playwright test bookPreview exportAudit pdfExport uiBookNavigation
```

Executar ainda os checks comuns do índice e os escopos adicionais aplicáveis. Uma mudança de UI não autoriza alterar banco, regras de exportação, mecanismos de backup ou fontes do manuscrito.
