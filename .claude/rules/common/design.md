---
paths:
  - "design/mockup/**"
  - "design/design-language/**"
  - "src/**/*.{tsx,css}"
---

# Design

How colour, themes, widths and motion work in any project. This project's colours, type, widths and timings are in `.claude/rules/project/design.md`, and what every design is judged by is in `.claude/rules/common/principles.md`.

## Colour and themes

- **Colour is by role, never by palette.** A variable is named for what it is for, not for one theme's colour.
- **Every theme declares the same custom properties** (`npm run check:themes`). A new variable lands in every theme in the same change.
- **One theme per page.** The theme lives only on `<html data-theme>`, and a `data-theme` scope is never nested.
- **Contrast is measured, never judged by eye alone.** A session that changes a palette measures again, and updates the theme's contrast table in `design/design-language/` in the same change. How much contrast a colour needs: `.claude/rules/project/design.md`.

## Widths

Every page works at a desktop and a phone width, and its tests hold both.

## Motion

When the system asks for reduced motion (`prefers-reduced-motion`), every transition and animation is off, except the ones `.claude/rules/project/design.md › Motion` names.
