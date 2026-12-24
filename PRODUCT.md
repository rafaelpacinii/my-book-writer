# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Escritores que alternam entre planejar, redigir e revisar uma obra. Durante a escrita,
consultam personagens, lugares e eventos sem querer perder o trecho em andamento.

## Product Purpose

My Book Writer reúne manuscrito e contexto narrativo no mesmo estúdio desktop.
Uma jornada bem-sucedida permite retomar o livro, conferir uma informação,
continuar a escrever e recuperar uma versão anterior com confiança.

## Operating Context

A plataforma web descreve a renderização React/Vite dentro do Tauri. O produto é
desktop local-first, usado com teclado, ponteiro e janelas redimensionáveis.
O navegador com dados fictícios é uma prévia de desenvolvimento.

## Capabilities and Constraints

A Biblioteca organiza livros avulsos, Séries e Universos. O Códice relaciona fichas
e documentos à obra. Capítulos, trama, cronologia, revisão, versões, páginas
iniciais e exportação fazem parte do trabalho local. Respeitar o escopo ativo,
as [regras editoriais](docs/BUSINESS_RULES.md) e o [estado implementado](docs/SYSTEM_STATE.md).
Não prometer sincronização ou exigir conta para escrever.

## Brand Commitments

Português brasileiro, tom acolhedor e direto. Nomear a ação e seu objeto.
Preservar a [identidade editorial](DESIGN.md), o menu lateral e a barra superior.

## Evidence on Hand

Usar [rotas](src/routes/AppRoutes.tsx), [dados sintéticos](src/tests/fixtures/book.ts)
e [cenários de navegador](src/tests/e2e/). Nunca usar manuscritos, perfis ou backups reais.

## Product Principles

- Manter a escrita disponível offline e comunicar o resultado real do salvamento.
- Conservar contexto, rascunho e posição durante consultas e retornos.
- Repetir convenções entre tarefas equivalentes e reduzir distrações durante a escrita.

## Accessibility & Inclusion

Prever operação por teclado, foco visível, nomes acessíveis, contraste nos dois
temas e movimento reduzido. Aplicar os [critérios de revisão](docs/ui-quality.md).
