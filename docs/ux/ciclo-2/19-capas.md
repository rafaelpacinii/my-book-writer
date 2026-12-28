# Fase 19 · Estúdio de capas proporcionais

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Antigravity · Rodada 2 |
| Branch proposta | `feature/covers-19-studio` |
| Requisitos | R06, R05 |
| Depende de | C01, C02 e reserva de dados com Codex. Fornece C05 e C09 |
| Reserva e pontos de entrada | Novo estúdio, `CoverPreview`, `useCoverUpload`, `useBookSettings`, imagens de Biblioteca, serviço de ativos e exportadores. Codex coordena registros, migrações e backup |
| Impeccable | `shape` → `layout`, `adapt`, `optimize` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Importar uma fotografia, enquadrar, compor a capa com título e autoria e reabrir o projeto para ajustes sem degradar o original. A arte apresentada corresponde ao formato físico escolhido.

## Lotes

**19.1 · Entradas e contrato.** Usar a mesma experiência em Novo livro, Configurações da obra e Biblioteca. Preservar o formulário e a capa anterior até aplicar. Para obra nova usar sessão temporária e vincular ao ID final apenas quando o livro existir. Importar PNG, JPEG e WebP dentro das regras vigentes. Validar bytes, dimensões, orientação e memória antes de decodificar. Não buscar fontes ou imagens externas.

**19.2 · Geometria.** Proporção da frente = largura física ÷ altura física, usando as unidades do formato ativo. Um livro de 14 × 21 cm usa 2:3, um de 16 × 23 cm usa 16:23 e um A5 usa 148:210. Em preencher usar a maior escala entre os dois eixos. Em ajustar usar a menor e explicitar o fundo. Nunca esticar. Recorte, deslocamento e zoom são parâmetros reversíveis. Salvar posições normalizadas e resolução de renderização. Na mudança de formato mostrar o novo enquadramento antes de substituir. Sem dimensões válidas bloquear aplicação com orientação para selecionar formato.

**19.3 · Ferramentas.** Corte, zoom, reposição, rotação, espelhamento, brilho, contraste, saturação, temperatura, exposição, nitidez, filtros reutilizáveis, fundo e restauração do original. Mostrar guias, área segura e resolução efetiva após recorte. Fornecer campos numéricos e teclado. Avisar quando os pixels disponíveis ficarem abaixo da resolução de saída escolhida. Não prometer qualidade de impressão pela simples ampliação.

**19.4 · Composição.** Camadas de imagens, texto, formas, linhas, molduras e degradês. Título, subtítulo, autoria e texto livre. Escolher fonte local, tamanho, cor, alinhamento, espaçamento e opacidade. Transformar, bloquear, ocultar, duplicar, excluir e ordenar por C02. Histórico de desfazer/refazer por gesto completo. Modelos reutilizáveis sem incorporar ativos privados inadvertidamente. Inspecionar em tamanho real e como miniatura. Em janela pequena, controles por painel e acesso permanente a aplicar e cancelar.

**19.5 · Persistência.** Receita versionada e originais gerenciados separados da imagem final. Renderizar prévia leve durante o gesto e saída final a partir do original em segundo plano. Proteger contra render atrasado, falta de espaço e revisão concorrente. Atualizar capa compartilhada de Início, Biblioteca, Configurações e Livro só após confirmação. Imagens existentes viram camada inicial apenas ao editar. Conservar a capa geométrica quando não houver imagem.

**19.6 · Saídas.** Exportar PNG e JPEG independentes. Oferecer inclusão explícita da frente, inicialmente desligada para manter comportamento anterior. PDF como primeira página proporcional, EPUB como recurso de capa identificado no pacote e DOCX como imagem incorporada em página de abertura. Evitar duplicação e validar sumário, numeração, títulos iniciais e prévia. Falha de PDF não bloqueia os outros formatos. Não alterar silenciosamente margens do manuscrito.

## Aceite

- [ ] Após salvar a capa, conferir a retomada na Biblioteca e no Início. Cancelar preserva a capa anterior e o marcador do último capítulo.

- [ ] Formatos previstos e personalizado, imagens vertical, horizontal e quadrada, mudança de tamanho, cancelar e recuperar. Erro máximo de um pixel por arredondamento no render.
- [ ] Reabrir mantém camadas, enquadramento e original. Cancelar livro novo não deixa registros definitivos.
- [ ] Restaurar backup em perfil descartável, editar novamente e conferir capa nas três saídas com inclusão ligada e desligada.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `coverStudio.spec.ts`, testes de transformações, render, migração de capa legada, pacote EPUB, relacionamentos DOCX e página PDF.
- **Entregar:** C05 e C09, matriz de formatos, artefatos sintéticos, limites de resolução, contrato de backup integrado e leitores efetivamente verificados.

```bash
npx playwright test bookSettings preparationForms libraryCreationPanel uiBookNavigation bookPreview pdfExport exportAudit --project chromium --project firefox
```
