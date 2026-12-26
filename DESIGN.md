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

<!-- impeccable:design-map -->
Name: My Book Writer
Colors: background #F4F3EF, surface #FAF9F6, foreground #222621, primary #4B5E47, primary-foreground #FFFFFF, app-chrome #E4E5DE, dark-background #171816, dark-surface #212320, dark-foreground #ECEEE8, dark-primary #ADC2A5 (+2 more in the frontmatter)
Fonts: EB Garamond (display); Inter (controls)
Radius: control 8px
Map: src/styles/globals.css
Map: src/lib/branding/tokens.css
Map: src/components/ui/
Map: docs/design-system/README.md
Map: src/components/ui/buttonStyles.ts
Map: src/components/shared/interactions.css
Map: docs/frontend-design.md
Full: .impeccable/design-full.md (read a section when you need its detail)
