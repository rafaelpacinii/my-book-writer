# Fase 22 · Validação integrada e encerramento

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos e dados sintéticos](contratos.md)

**Rodada 7 · R01–R10 · C01–C11.** Começar a reunir evidências na primeira rodada. Executar a bateria final com as fases 11–21 integradas na mesma revisão. Um teste isolado com o provedor simulado continua útil para diagnóstico.

| Responsável | Branch proposta e reserva | Entrega |
|---|---|---|
| Codex | `feature/ux-22-dados` · testes de migração, integração, backup, jornadas de dados e relatório consolidado | Rastrear gravações e recuperação, evidência desktop e decisão de encerramento por requisito |
| Antigravity | `feature/ux-22-visual` · suítes de acessibilidade e interação, capturas e relatório visual | Recontar controles e gestos, verificar consistência e entregar resultados do Impeccable |
| Ambos | Worktrees `my-book-writer-ux-22-dados` e `my-book-writer-ux-22-visual` · portas de sempre | Executar a jornada do outro. Corrigir no domínio responsável, atualizar o SHA e repetir a parte afetada |

## 22.1 · Congelar o cenário

Registrar base, sistema, versão da WebView, navegadores, escala, fontes, tema e opções de movimento. Preparar perfil temporário vazio e perfil sintético migrado. Trabalhar desconectado da rede durante o fluxo local. Usar Aurora e os volumes definidos nos contratos. Verificar que o outro perfil não tem acesso a resultados, anexos nem históricos do primeiro.

## 22.2 · Jornadas obrigatórias

| Jornada e responsável pelo primeiro teste | Passos no mesmo perfil | Evidência esperada |
|---|---|---|
| J1 · Antigravity · R01, R05 | Abrir menus e diálogos de cada rota. Passar por todas as variantes, focar pelo teclado, arrastar e cancelar. Repetir com movimento reduzido | Inventário por controle com cobertura e exceções justificadas. Vizinhos mudam antes de soltar. Ordem, foco e cliques preservados ao cancelar |
| J2 · Codex · R02, R04, R10 | Criar mundo vazio, conectar V1 e V2, iniciar ficha, interromper, retomar, tentar concluir incompleta, preencher e abrir em Todos | Uma identidade em leitura nas duas obras, edição explícita, nenhuma ficha publicada parcialmente. Obra avulsa isolada |
| J3 · Antigravity · R03, R05, R10 | Variar quantidade de imagens, orientação e largura. Reordenar, ampliar, escolher retrato, remover, cancelar e simular arquivo inválido | Sem coluna inútil, perda de proporção ou salto de foco. Leitura não altera dados. Miniaturas recuperáveis |
| J4 · Codex · R02, R07, R08 | Relacionar Irene à Ilha, registrar mudança temporal, marcar local no mapa, consultar capítulos antes e depois do evento e voltar ao texto | Mesmo recorte temporal na ficha e no painel. Retorno preserva cursor, obra e rolagem. Homônimos continuam distintos |
| J5 · Codex · R05, R07 | Pelo livro e pelo Códice acessar tramas e cronologia. Mover capítulo entre arcos e mudar estágio separadamente. Tentar duplicar vínculo e simular falha | Texto, posição editorial e demais vínculos intactos. Uma confirmação por gesto válido. Sem gravação em cancelamento |
| J6 · Antigravity · R08, R09 | Manter o Códice à esquerda e alternar Capítulos, Revisão e Histórico à direita com seleção ativa. Pesquisar acentos e trechos entre páginas, substituir, desfazer e testar alinhamento, revisão e versões | Foco previsível, correspondências corretas e integridade de marcas. Sem atalho disparado durante composição IME |
| J7 · Antigravity · R06, R09 | Compor capa, alterar formato, reabrir e exportar cada saída com e sem capa. Conferir trechos alinhados e quebras | Proporção e composição preservadas, ausência de capa duplicada, texto pesquisável onde suportado e conteúdo editorial conferido |
| J8 · Codex · R02–R10 | Reabrir no desktop, gerar backup, restaurar em outro perfil descartável, repetir consulta, editar e exportar. Tentar restauração interrompida | Conferir IDs, contagens, ordens, versões, ativos e referências. A falha preserva estado recuperável, sem substituir a única cópia |
| J9 · Codex · R02, R09 | Encerrar o desktop e continuar escrevendo por Início e Biblioteca. Repetir com capítulo removido | Uma ação abre o trecho válido. Ausência do capítulo oferece retorno seguro |
| J10 · Ambos · R02, R04 | No Volume II abrir o Códice à esquerda, buscar um lugar do Volume I, ampliar a consulta e voltar | Resultado identificado, ficha única, texto e seleção do Volume II preservados. Nenhuma alteração editorial ou transferência de ficha |
| J11 · Ambos · R09, R10 | Selecionar nome no texto, cadastrar ficha rápida, simular falha, repetir, enriquecer e reabrir | Uma identidade e vínculos atômicos. Homônimos preservados. Nenhum texto alterado |
| J12 · Codex · R02, R07 | Consultar relação, local e trama em capítulos anteriores e posteriores a uma mudança | Resposta coerente com o ponto narrativo, sem inventar informação ausente |
| J13 · Antigravity · R01, R02 | Percorrer Início, raiz, universo vazio, série independente, livro, Configurações e outro perfil. Expandir recentes | Botão estável abaixo de Biblioteca, disponível só com projeto válido. Nenhum contexto residual |
| J14 · Ambos · R05, R08, R09 | Com ficha aberta, alternar repetidamente as vistas direitas, arrastar capítulos, redimensionar, digitar e desfazer | Mesma seleção, comentário e anotação recuperáveis. A divisória não reordena capítulos. Sem degradação progressiva |
| J15 · Antigravity · R01, R08 | Testar dica por mouse, foco e toque, leitor de tela, atalhos, abas, Escape, modo foco, zoom, reversão do slide e movimento reduzido | Desabilitado explicável e inoperante. Foco retorna à origem, apenas uma sobreposição ativa, nenhum salto no texto |

### Medidas da jornada

Com dados sintéticos e ponto de partida registrado, contar ativações por mouse e teclado separadamente, excluindo digitação. Metas para o caminho direto com controles visíveis: uma ação para retomar, abrir ou fechar a consulta, até duas para consultar ficha vinculada ou ampliar a abrangência e até três para cadastro por seleção sem homônimos. Registrar separadamente confirmações necessárias e caminhos compactos. Exigir zero perda de posição válida e zero gravação editorial ao trocar a abrangência.

Testar com 559, 560 e 561 px restantes para o texto após descontar as laterais. Em janela ampla, provar simultaneidade. Em janela estreita, verificar recolhimento automático, recuperação da vista anterior e respeito ao fechamento manual. Durante o slide, alternar rapidamente o botão e confirmar o último estado solicitado.

## 22.3 · Matriz de ambiente

- **Navegadores.** Rodar Chromium e Firefox com a prévia da árvore correta. Manter restrições de plataforma das suítes existentes e explicar cada teste pulado. Registrar separadamente diffs visuais do ambiente de referência.
- **Layout.** Cobrir 320, 440, 800 × 600, 1024 × 768, 1440 × 900, 1920 × 1080 e 2560 px, ambos os temas, navegação recolhida e expandida onde couber. Verificar um pixel antes, no ponto e depois de cada quebra alterada. Incluir nomes longos, vazios, carregamento, erro, recuperação, arquivo e sem resultados.
- **Impeccable.** Rever `shape` de cada jornada e aplicar `critique`, `audit` e `polish`. Comparar tela principal e adjacentes lado a lado. Verificar hierarquia, densidade, primeiro conteúdo útil, legibilidade e feedback. Executar axe WCAG 2.1 AA e revisão manual de ordem de foco, teclado, leitor de tela, zoom, contraste e movimento reduzido.
- **Desktop.** Testar Tauri com SQLite real e Windows WebView2 em 100%, 125% e 150% de escala. Verificar diálogos de arquivo, arraste externo e interno, perda de captura, teclas de composição e recuperação após reinício. Identificar a plataforma de cada evidência.
- **Carga.** Comparar na mesma máquina com a base usando 60 capítulos, texto de 96 parágrafos e 64 imagens. Repetir abertura, busca, rolagem, gesto e troca de painel cinco vezes após aquecimento. Anotar mediana, pior caso, travamentos, chamadas IPC e memória após fechar. Investigar regressões reproduzíveis e retenção crescente.
- **Acervos sintéticos.** Medir com 100, 1.000 e 10.000 fichas. Metas iniciais na máquina de referência: abertura com cache até 100 ms, busca estabilizada até 200 ms e troca de abrangência com cache até 150 ms. Registrar impacto na digitação e consultas IPC por operação.

## 22.4 · Execução e saída

Com a prévia e a variável da sua porta preparadas conforme o acordo, executar a validação do conjunto. Codex coordena o escopo completo. Antigravity anexa a revisão visual e as suítes específicas. Criar testes próprios para as jornadas novas.

```bash
git rev-parse HEAD
git status --short --branch
python3 scripts/ai_checks.py verify --scope all
npx playwright test --project chromium --project firefox
git diff --check
```

Registrar uma linha por requisito e plataforma, com jornada, SHA, estado, comando, resultado observado, evidência, pendência e responsável. Estados válidos são **aprovado**, **falhou**, **bloqueado** e **não executado**. Revalidar em árvore limpa após a última integração.

- [ ] Nenhuma perda de dados, mistura de perfis ou corrupção de arquivo. Em falha de migração parar a ativação, preservar cópia e testar recuperação em perfil isolado. Reverter código por fluxo revisado e corrigir esquema por nova migração.
- [ ] Todas as dez linhas do índice têm evidência, sem requisito essencial pendente. Uma falha de ambiente permanece aberta até haver execução válida.
- [ ] Atualizar documentação de comportamento, decisões visuais, estado e tarefas com resultados reproduzíveis. Preservar o histórico de exceções e identificar agentes responsáveis pelo retorno.
- [ ] Fornecer resumo final com riscos e comandos de entrega. A aprovação de QA não inicia release nem publicação.
