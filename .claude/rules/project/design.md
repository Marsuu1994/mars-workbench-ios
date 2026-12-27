---
paths:
  - "design/mockup/**"
  - "DumpApp/**/*.swift"
---

# Project design

How this app looks. What every design is judged by is in `.claude/rules/common/principles.md`. `.claude/rules/common/design.md` is about web themes and widths, which this app doesn't have.

## Colour and type

- **System styles over fixed ones**: `.font(.footnote)`, `.foregroundStyle(.secondary)`, so Dynamic Type and dark mode work without code.
- **A fixed colour only where it means something**, such as red for an invalid token.
- **Copy** is short, plain English.

## Widths

The app runs on iPhone only, so a mockup is drawn at a phone's width.

## Motion

The app has no motion of its own: what moves is the system's.

## Mockups

The 设计 tab (`.claude/rules/common/mockups.md › The four tabs`) is one page, whatever the number of parts.
