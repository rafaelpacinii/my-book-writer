---
name: My Book Writer
description: Estúdio desktop de escrita com identidade editorial acolhedora.
colors:
  background: "#F4F3EF"
  surface: "#FAF9F6"
  foreground: "#222621"
  primary: "#4B5E47"
  primary-foreground: "#FFFFFF"
  app-chrome: "#E4E5DE"
  dark-background: "#171816"
  dark-surface: "#212320"
  dark-foreground: "#ECEEE8"
  dark-primary: "#ADC2A5"
  dark-primary-foreground: "#182015"
  dark-app-chrome: "#10120F"
typography:
  display:
    fontFamily: "EB Garamond, Georgia, serif"
  controls:
    fontFamily: "Inter, sans-serif"
rounded:
  control: "8px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
---

# My Book Writer

## Overview

Editorial acolhedor. As capas geométricas identificam as obras. A serifa marca a
hierarquia editorial e as ferramentas ficam em segundo plano durante a escrita.
O escopo de evolução são as páginas internas. Preservar a barra superior de 48 px
e o menu global de 48 ou 216 px, inclusive navegação, perfil e comportamento.

## Colors

Os valores acima registram os temas atuais. Implementar com os tokens semânticos de
[globals.css](src/styles/globals.css) e [branding](src/lib/branding/tokens.css).
Reservar app-chrome à moldura global. Painéis locais usam surface. Ao alterar os tokens
da aplicação, revisar esta correspondência nos dois temas.

## Typography

EB Garamond para títulos editoriais, Inter para comandos, rótulos e descrições.
A tipografia configurável do manuscrito tem precedência na área de escrita.
Usar fontes locais e ícones Lucide, com nome acessível para cada ação.

## Layout

AppShell fornece margens e rolagem. PageContent e PageHeader organizam o conteúdo.
Coleções crescem com a janela. Formulários limitam grupos de campos. A escrita contínua
visa 62–72 caracteres por linha. A prévia paginada respeita formato, margens e zoom.
O caminho contextual fica na barra superior.

## Elevation & Depth

Separar painéis por superfície e divisórias sutis. Reservar o destaque de profundidade
para objetos como capas e camadas temporárias. Manter visíveis foco e seleção.

## Shapes

Reutilizar os raios e bordas das [primitivas](src/components/ui/) e preservar as
silhuetas distintas de livro, pilha de volumes e leque de universo.

## Components

O [catálogo editorial](docs/design-system/README.md) reúne medidas observadas,
componentes interativos e critérios propostos para a comparação entre páginas.

Usar [variantes de botão](src/components/ui/buttonStyles.ts), LoadingRegion e ErrorState.
Preservar a primeira posição da criação nos catálogos e contar apenas resultados reais.
Reutilizar [movimento](src/components/shared/interactions.css) de 120 ms nos controles,
180 ms nas capas e 200 ms nos painéis de entrada, respeitando movimento reduzido.

## Do's and Don'ts

- Comparar páginas equivalentes lado a lado, com os mesmos dados, tema e janela.
- Manter a posição das ações equivalentes e explicar exceções pela tarefa do escritor.
- Evitar repetir o caminho global, introduzir métricas fictícias ou remontar editores para animar.
- Consultar as [decisões por rota](docs/frontend-design.md) antes de propor outra direção.
