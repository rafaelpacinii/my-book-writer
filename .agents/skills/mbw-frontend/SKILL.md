---
name: mbw-frontend
description: "Implementar ou corrigir React, hooks e clientes IPC do My Book Writer respeitando bundle estático Vite, estados de UI e testes de navegador."
---

# mbw-frontend

Para mudanças visuais ou de fluxo, aplique [mbw-design](../mbw-design/SKILL.md)
antes de implementar. Compare a tela com outra da mesma família e preserve a moldura global.

Leia [regras frontend](../../../src/AGENTS.md),
[design](../../../docs/frontend-design.md) e [qualidade](../../../docs/ui-quality.md).
Reutilize direção visual já aprovada; siga o processo de referências somente
quando uma nova tela/direção depender de escolha ainda não feita.

- Preserve TSX ≤70 linhas e rotas compositivas em `src/routes/`. Extraia hooks
  para estado/efeitos e utilitários para cálculo puro; não compacte JSX para passar no verificador.
- Mantenha o frontend como SPA estática React + Vite + React Router compatível com
  a CSP `script-src 'self'` do Tauri (sem servidor Node ou `<script>` inline).
- Use clientes em `src/lib/api/` e invalidação em `src/lib/data/`. Preserve revisão
  esperada, escopo de caches e descarte de respostas tardias. Não acesse disco/SQL.
- Verifique loading, vazio, erro/retry, sucesso, teclado, temas e janela estreita.
- Execute `python3 scripts/ai_checks.py verify --scope frontend` e regressões
  Playwright pertinentes. Não aceite baselines automaticamente. Browser mocks
  não comprovam persistência desktop; alterações IPC também exigem checks nativos.
