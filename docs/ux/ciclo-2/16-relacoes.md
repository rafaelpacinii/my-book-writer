# Fase 16 · Relações, referências e continuidade

[Índice](README.md) · [Acordo de trabalho](coordenacao.md) · [Contratos](contratos.md)

| Controle | Definição |
|---|---|
| Responsável | Codex · Rodada 4 |
| Branch proposta | `feature/worldbuilding-16-relations` |
| Requisitos | R02, R04, R07 |
| Depende de | C03 e C04. Fornecer C06 para 20 no início da rodada |
| Reserva e pontos de entrada | Serviços do Códice e worldbuilding, recursos de pesquisa, painel de relações do dossiê, novos módulos de grafo e evolução. Não alterar os arquivos de consulta do editor reservados pela fase 20 |
| Impeccable | `shape` → `layout`, `clarify`, `harden`, `optimize` → `critique`, `audit`, `polish` |

## Resultado para o escritor

Responder quem conhece quem, onde uma entidade aparece e o que já era verdade no capítulo em edição. Distinguir fatos declarados, referências e hipóteses.

## Lotes

**16.1 · Relações.** Identificar origem, destino, tipo, direção, relação inversa opcional, descrição, fonte e período de validade. Suportar família, organização, nascimento, posse, domínio territorial, religião, participação e causa. Exibir a inversa a partir da mesma relação. Não duplicar a escrita nem confundir relação simétrica com parentesco dirigido. Detectar duplicação e ciclos de ascendência. Permitir vínculos narrativos cíclicos legítimos.

**16.2 · Grafo e consulta.** Iniciar pela ficha em foco, expandir vizinhos sob demanda, filtrar por tipo e profundidade, ampliar, deslocar, organizar automaticamente e salvar posições manuais. Mostrar legenda e direção. Oferecer a mesma consulta em lista navegável. Abrir ficha e voltar à seleção e zoom anteriores. Gerar árvore genealógica apenas das relações familiares. Não recarregar o grafo inteiro a cada alteração de filtro.

**16.3 · Menções e referências inversas.** Indexar localmente nomes, aliases, descrições, campos, texto de documentos e capítulos por perfil e escopo. Atualizar após gravação confirmada e reconstruir após restauração. Tratar acentos, limites de palavra, nomes compostos e homônimos. Listar trecho, livro, capítulo e origem. Uma menção detectada vira aparição declarada apenas após confirmação. Separar links de campos, ocorrências textuais, POV, presença e local. Ignorar sugestão sem modificar a prosa.

**16.4 · Progressão.** Registrar mudança de atributo ou relação com referência a capítulo ou evento e valor anterior disponível. Antes da fase 17 usar IDs de eventos existentes. Depois dela incorporar intervalos estruturados. Por padrão consultar posição narrativa do livro em uso. Para data histórica explícita consultar cronologia. Não misturar ordens de volumes independentes. Mostrar origem e ambiguidade quando não houver comparação segura. Na consulta rápida ocultar dados futuros identificados e permitir revelação consciente.

**16.5 · Continuidade.** Emitir avisos rastreáveis para referências quebradas, duplicatas prováveis, datas incompatíveis, vida e morte, relações conflitantes e aparições para revisão. Calcular apenas quando existirem dados comparáveis. Exibir regra, evidência, origem, abrir, ignorar e resolver. Reavaliar quando o dado mudar. Nunca corrigir automaticamente o universo ou o manuscrito.

## Aceite

- [ ] Consultar relações e estado vigente antes e depois de um evento pelo Códice à esquerda. Distinguir sugestões de vínculos confirmados e respeitar o ponto narrativo do capítulo.

- [ ] Irene e uma homônima geram sugestão ambígua, sem vínculo automático. Alias e aparição manual permanecem distinguíveis.
- [ ] Alterar uma relação atualiza a inversa, grafo, lista e árvore quando aplicável. Arquivo bloqueia alterações.
- [ ] Uma mudança introduzida no capítulo 8 não vaza na consulta do capítulo 3. Reordenar capítulos, editar data e restaurar backup atualizam a consulta.

## Verificação e passagem

- Executar os [checks por escopo](coordenacao.md) e repetir a jornada de quem recebe a mudança. Filtros Playwright existentes abaixo.
- **Cobertura nova a criar:** `worldRelations.spec.ts`, `worldContinuity.spec.ts`, testes de aliases, temporalidade, homônimos, ciclos, índices e fronteiras de perfil.
- **Entregar:** C06 com resultados de exemplo para estado vigente, informação futura, ambiguidade e referência quebrada. Informar ao agente de 20 como navegar sem perder o capítulo.

```bash
npx playwright test codexStructure codexSheet phases34Worldbuilding editorCodexReturn --project chromium --project firefox
```
