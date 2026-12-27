---
paths:
  - "**/*.{ts,tsx,mts,mjs,css}"
---

# Code style

How code is written in any project. What only this project's code follows is in `.claude/rules/project/code.md`.

## General

- **DRY — one definition per piece of logic, markup or type.**
  - Markup that repeats with only data or colour differences becomes one parameterized sub-component.
  - A colour difference comes from a `Record<Key, string>` of literal Tailwind classes, never a class built from a variable (`` `bg-${accent}` ``), so Tailwind can see every class.
  - Identical type shapes collapse to one, which each file imports. Shapes sharing a core are derived from a base (`Pick`, `Omit`, `extends`).
- Each component has a file of its own, named after it (ESLint checks one component per file). Components that belong together go in one kebab-case folder, named for the group. A small block that needs its parent's variables is a render function inside the parent, not a component.
- **Destructure** when two or more properties of the same object are used, instead of repeating `obj.a`, `obj.b`. A single one-off access can stay.
  - Bad: `const feed = useDumpFeed(...); … feed.entries … feed.hasMore`.
  - Good: `const {entries, hasMore} = useDumpFeed(...);`.
- Props are explicitly typed, preferably with an `interface`.
- **Name things plainly — clear and boring beats short or clever.** A function says what it returns or does, and what it looks up by: `getPlanContextByPlanId(userId, planId)`. A variable or parameter, callback parameters included, says what it holds.
  - Full words only: `id` and `prev` (setState updater) are fine. ESLint flags single letters, except those `eslint.config.mjs` allows.
- **A workaround is the last resort**: code that only gets around someone else's bug.
  - Before writing one, the session tries a fix in its own code or a newer version of the dependency.
  - A new one goes under For Mars to confirm in the PR description, with what the session tried first.
  - Its comment opens with `Workaround (<whose>):`, says what breaks without it, and links the upstream issue if there is one.
  - Before upgrading a dependency, the session searches for `Workaround (<its name>` and deletes the ones the new version doesn't need.
- **Next.js APIs outrun training data.** Before using a routing, rendering, caching, server-action or `next.config` API you haven't checked for this version, read its page in `node_modules/next/dist/docs/`, the docs of the installed version.

## Enums

- Use enum constants, never raw strings.
- **Maps are `Record<Enum, T>`; branching is a `switch` whose `default` asserts `never`.** Either way a new enum value fails to compile until it is handled.

## JSX & components

- **Keep the return statement an outline.** Conditional or complex JSX becomes a named render function with access to the component's scope; reusable pieces become sub-components.
- **No magic literals.** Fixed, non-user-facing literals — routes, numbers, durations, style tokens — go into an exported constant in a `constants.ts` next to the component. Copy that a test also reads (a page's heading) lives in a constant or a content file, so the test reads the same string.
- **A function passed to a prop that is empty or one line is written on the prop**, with no name above the return. One that several props in the same file use is the exception: it is defined once, and each prop takes it.
  - Bad: `const NOOP = () => {};` above the component, for the one `onClose={NOOP}`.
  - Good: `onClose={() => {}}`.
- **Server Components are the default.** Add `'use client'` only when interactivity requires it, on the smallest component that needs it.

## Styling

- Style with Tailwind utility classes, never inline styles. `style` carries only dynamic values, such as a CSS variable or a computed width.
- Colours come from the theme's variables, never hardcoded colours like `text-gray-600` (`.claude/rules/common/design.md › Colour and themes`).
- Icons come from the project's one icon package. Brand marks, charts and figures draw their own SVG.

## Copy

Where the words come from is in `.claude/rules/common/specs.md › Content`, and how they read is in `.claude/rules/common/principles.md › 3. Feedback`, 3.5 to 3.8.

## Tooling

Prettier owns formatting (`.prettierrc.json`), so don't hand-tune spacing or quotes against it. ESLint owns correctness (`eslint.config.mjs`).
