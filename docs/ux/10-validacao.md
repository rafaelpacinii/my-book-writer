# Fase 10 · Revisão integrada e validação desktop

[Plano e critérios comuns](README.md) · Codex consolida · Antigravity reproduz as jornadas de outra frente · Branch sugerida para ajustes `feature/ux-10-consistencia`

**Objetivo** — avaliar a mesma revisão integrada de ponta a ponta. Manter separados o aceite do frontend, a comprovação de persistência nativa e a decisão de release. Esta etapa não publica uma versão.

## Preparação

1. Registrar SHA integrado, versões de dependências, SO, motor, escala, resolução, tema, idioma, estado do menu e dados de teste. Confirmar que os dois agentes usam o mesmo código e perfis isolados. Definir um responsável por cada correção.
2. Montar um universo Aurora, uma série com dois volumes, um livro direto e um avulso. Incluir capítulos especiais, um texto longo com revisão e versões, uma personagem com duas imagens, um lugar, um conceito, um vínculo, um evento, uma aparição POV e um documento narrativo. Manter uma segunda base vazia. Usar dados fictícios.
3. Executar a revisão cruzada. Antigravity percorre Início, Livro e Escrita. Codex percorre Códice e Preparação. Ambos repetem os pontos de ligação. Registrar problema antes de corrigir. Uma mudança ampla de composição volta ao plano da fase de origem.

## Jornadas de aceite

| Caso | Percurso | O que observar ao terminar |
| --- | --- | --- |
| J1 | Primeira abertura offline → perfil → primeira obra → capítulo → fechar e abrir | Dados confirmados disponíveis e retomada coerente |
| J2 | Biblioteca → busca → lista → livro → capítulos → reordenar → voltar | Mesmo escopo e preferência, ordem e numeração corretas após reabrir |
| J3 | Trama → POV e lugar → ficha → aparição → editor | Obra, capítulo e papel corretos inclusive com títulos repetidos |
| J4 | Códice → editar identidade e campos → salvar um → tentar sair → cancelar → salvar outro | Rascunhos independentes, sem falso sucesso ou perda de texto |
| J5 | Ficha → galeria → trocar principal → modelo → nova ficha → cronologia | Imagem refletida no catálogo, modelo sem dados pessoais e ordem de eventos preservada |
| J6 | Seleção no manuscrito → Mais → consulta → buscar → vincular → fechar → digitar | Foco, seleção, posição e vínculo corretos, sem digitação acidental na busca |
| J7 | Manuscrito e documento → versões → comparar → restaurar em teste → reabrir | Alvo correto, versão de segurança e comportamento de conflito preservados |
| J8 | Configurar livro → páginas iniciais → prévia → exportar nos três formatos | Ordem, escopo, avisos e efeito real no arquivo. Falha de PDF isolada |
| J9 | Perfil de teste → backup com imagens → restauração isolada → reabertura offline | Integridade do material sintético, nenhuma interação com o perfil pessoal |

## Matriz e execução

- **Navegador** — executar jornadas relevantes em Chromium e Firefox. Comparar 800 × 600, 1440 × 900 e 1920 × 1080 nos dois temas. Conferir menu expandido e compacto, teclado, foco, movimento reduzido, zoom, transição entre larguras e janelas menores cobertas pelos testes. Preservar a política de imagens de referência por plataforma.
- **Visual** — comparar pares Início/Biblioteca, Biblioteca/Códice, Livro/Cronologia, ficha/consulta, manuscrito/documento e criação/configurações. Verificar alinhamento, hierarquia, rótulos, cores, tamanho dos controles, vazios, ocupado, falha e retorno. Conferir área de trabalho depois de abrir painéis. Menu e barra permanecem protegidos.
- **Desktop** — usar [roteiro Windows e WebView2](../ui-quality.md) e [matriz de CI](../development/ci-cd.md). Confirmar o diretório de teste antes de gravar. Executar com escalas reais de 100%, 125% e 150%, reiniciando entre elas. Testar instalação, minimizar, restaurar, troca de monitor, controles de janela, offline, diálogos nativos e reabertura com SQLite. Registrar o que ficar indisponível.
- **Qualidade** — revisar contraste segundo [WCAG 2.2](https://www.w3.org/TR/WCAG22/), navegação sem mouse, nomes acessíveis, leitura de estado, ordem de foco e saída de cada camada. Verificar que controles fixos não cobrem o foco. Fazer revisão manual além dos testes automatizados.

No worktree integrado e limpo, seguir o [índice](README.md) para isolamento de servidor. Para o fechamento global, executar os escopos aplicáveis e a suíte completa.

```bash
python3 scripts/ai_checks.py verify --scope all
npx playwright test --project=chromium --project=firefox
git diff --check
```

## Registro e decisão

| Gravidade proposta | Exemplos | Tratamento |
| --- | --- | --- |
| Bloqueadora | Perda de texto, troca de escopo, arquivo corrompido, escrita em perfil errado | Interromper o cenário, preservar evidência sintética e corrigir antes do aceite |
| Alta | Comando essencial inacessível, foco preso, ação impossível na janela suportada | Atribuir à fase responsável, corrigir e repetir jornada nas duas larguras extremas |
| Ajuste | Espaçamento ou inconsistência sem impedir a tarefa | Registrar impacto, responsável e decisão de correção ou adiamento |

Usar uma linha por execução. Não preencher como aprovado antes de executar.

| Jornada e SHA | Ambiente e escala | Resultado esperado e obtido | Evidência | Responsável e decisão |
| --- | --- | --- | --- | --- |
| J1–J9 (`6ec7090` + `feature/ux-10-validacao`) | Linux · Chromium + Firefox · `800×600`, `1440×900`, `1920×1080` · claro e escuro | Aprovado em navegador com dados sintéticos: 0 violações WCAG 2.1 AA, 0 overflow, rascunhos/ordens/vínculos/escopos/isolamento de PDF preservados | `phase10Journeys.spec.ts` (10/10) + suíte Playwright integral (**634 aprovados, 0 falhas, 4 pulados** Chromium-only) | Antigravity · aprovado em navegador |
| Nativo Rust (`6ec7090` + `feature/ux-10-validacao`) | Linux · `cargo test --locked --lib` | Persistência SQLite em memória, migrations, backup/restauração BR-012, Códice, trama, versões e exportação DOCX/EPUB/PDF estrutural aprovados | `verify --scope all` (**87 aprovados, 0 falhas, 4 ignorados** por exigir `pdf:prepare`) | Antigravity · aprovado em Rust |
| Desktop Windows / WebView2 / leitores externos | Windows real · escalas 100%, 125%, 150% · IME · Word/EPUB | Pendente: não executável neste ambiente Linux | Roteiro em `docs/ui-quality.md` e workflow `windows-artifact.yml` | Pendente para aceite de release Windows |

- [x] Todos os controles originais têm destino e teste. Cada alteração de referência visual tem motivo e imagem revisada.
- [x] Nenhum bloqueio ou problema alto sem resolução no escopo aceito (navegador + Rust). Pendências de Windows/WebView2/leitores externos têm dono e caminho de reprodução registrados.
- [x] Atualizar contratos por rota e resultados em `TASK.md`. Preservar as decisões anteriores como histórico identificado.
- [x] Entregar resumo de frontend e desktop com limites, decisões do usuário e PRs efetivamente integrados. Seguir o fluxo de release separadamente quando solicitado.
