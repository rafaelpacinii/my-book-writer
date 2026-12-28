# Fase 14 · Criação completa, rascunho e leitura

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 3 |
| Branch proposta | `feature/worldbuilding-14-sheets` |
| Requisitos | R10, R02, R03, R05 |
| Depende de | C01–C05. Integrar galeria com 15 após disponibilizar o contrato do rascunho |
| Reserva e pontos de entrada | `CodexCreateDialog`, `useCodexCreate`, `useCodexDossier`, `SheetContent`, resumo, campos e estrutura. Antigravity possui os componentes internos da galeria |
| Impeccable | `shape` → `onboard`, `layout`, `clarify`, `harden` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Preencher a ficha em uma jornada contínua e entrar no dossiê concluído em modo de leitura, com uma única entrada clara para editar. Preservar configurações avançadas do modelo.

## Lotes

**14.1 · Inventário e rascunho.** Mapear identidade, tipo, papel, arquétipo, estado, resumo, tags, categorias, campos, documentos, imagens e relações. Para cada item definir obrigatório, validação, ajuda, valor inicial e escopo. Na criação pelo fluxo completo, exigir nome e todos os campos aplicáveis do modelo. Manter fichas antigas consultáveis sem preencher retroativamente lacunas. Tratar anexos e relações como complementos, salvo exigência do modelo. Se uma referência exigida não tiver alvo, permitir salvar o rascunho e criar o destino sem perder progresso. Guardar versão ou cópia estrutural do modelo no rascunho.

**14.2 · Criação.** Abrir área de trabalho local com passos navegáveis, progresso e retorno. Seguir a sequência proposta de tipo e modelo → identidade → categorias → imagens → vínculos → revisão. Suportar texto curto, longo, tags, escala, referência e documento. Mostrar os campos pendentes e distinguir os complementos. Valores como zero são válidos em escalas. Texto apenas com espaços não preenche um campo. Navegar para o primeiro inválido e permitir voltar sem perda. Se o modelo mudar, mostrar o que pode ser reaproveitado antes de descartar valores incompatíveis.

**14.3 · Recuperação.** Salvar rascunho local isolado por perfil e contexto, indicar estado e oferecer retomada ou descarte confirmado. Não mostrar como ficha publicada nem criar aparições por antecipação. Imagens e documentos provisórios ficam associados ao rascunho. Em duplicação de clique ou nova tentativa retornar a mesma ficha concluída. Falha deixa o rascunho inteiro em condições de reenvio.

**14.4 · Conclusão e edição.** Validar referências, limites e modelo no serviço. Confirmar identidade, estrutura, valores, documentos, vínculos e ativos em uma operação lógica recuperável. Abrir no dossiê em leitura, inclusive em fichas antigas vazias. Remover abertura automática em edição. O botão **Editar ficha** ativa as áreas pertinentes sem perder abas, rascunhos independentes ou ferramentas de modelo. Salvar valida e volta à leitura. Cancelar descarta somente após confirmação quando houver alterações. Preservar revisão própria dos documentos narrativos.

**14.5 · Layout.** Preservar resumo e referências laterais aprovados. Agrupar campos curtos em colunas flexíveis, deixar textos longos usar a linha, recolher grupos vazios em leitura e manter todos disponíveis na edição. Usar C02 em categorias e campos respeitando restrições de tipo. Escape fecha a camada mais interna. Slot de galeria aceita estado de leitura, edição, rascunho e arquivo.

## Aceite

- [ ] Integrar cadastro rápido, consulta esquerda e ficha completa pelo mesmo ID. A criação rápida explícita aceita nome e tipo, com vínculos atômicos e repetição segura. Enriquecer a ficha depois preserva o original até salvar. Um rascunho do fluxo completo continua privado até concluir.

- [ ] No fluxo completo, omitir cada tipo de campo aplicável bloqueia a conclusão na interface e no serviço. O rascunho permanece recuperável. Uma ficha antiga incompleta abre em leitura.
- [ ] Criar fichas por modelo mínimo e extenso, voltar entre passos, fechar, reabrir, trocar modelo, simular falha e concluir uma única vez.
- [ ] Interromper envio com imagem e documento não deixa ficha parcial nem ativo órfão. Editar ou cancelar não perde material anterior.
- [ ] Reabrir sempre em leitura. Ficha arquivada não expõe ação de edição. Atualizar testes que dependiam de criação instantânea, preservando sua intenção.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `sheetLifecycle.spec.ts`, testes de idempotência, migração, rascunho, validação e limpeza de temporários.
- **Entregar:** C04 e fábrica de criação reutilizável pelos testes de 15–21. Atualizar os fluxos de criação compartilhados uma única vez e orientar consumidores.

```bash
npx playwright test codexSheet codexStructure codexDossierLayout codexCatalog panelWorkspaces phases34Worldbuilding phase10Journeys --project chromium --project firefox
```
