---
paths:
  - "**/*.test.{ts,tsx}"
  - "e2e/**"
  - "test/**"
---

# Tests

How a test is written in any project. What only this project's tests follow, the layers it adds included, is in `.claude/rules/project/tests.md`.

These two files are the one home of the rules for writing a test. The `implement-spec` skill and the `implement-spec-reviewer` agent point here rather than restate them (`.claude/rules/common/doc-style.md › HOME-1`).

## Which layer

A behaviour is tested in the layer its logic lives in:

- a derivation in a pure helper: unit;
- what a component or a page shows, and what it does when the reader acts on it: component. That covers its parts and their look, layout and scrolling, hover, the theme, every motion and reduced motion. A displayed object is held only as `.claude/rules/project/tests.md › Displayed objects` says;
- a journey: e2e.

What a unit or component test can hold is held there, never by e2e alone. e2e is the high-level check, and holds only two things:

- **that a journey is wired end to end**: one test per journey, each action a `test.step` named by its ID, asserting that the action lands and the page shows it;
- **what only a real page load shows**:
  - the page as the server sends it, before any script runs;
  - an address opened on a new document;
  - what's still there after a reload.

A journey step may assert more as it passes, but it holds nothing a lower layer could. A break that only e2e catches is a lower-layer test missing.

The session decides each item's layer before it builds the item. When no layer fits an item, the session stops and raises it with the owner, who decides whether a new layer comes first.

## Every test

- **Assert the outcome, not how the code reaches it**: what the reader sees — text, roles, computed styles, layout measurements, the canvas's pixels — not class names or internal calls.
- **See it fail**:
  - A bug fix starts with a test that fails, in the lowest layer that reproduces it.
  - A test for behaviour not built yet fails before the code lands.
  - The session checks a test for behaviour that already exists by breaking the code once: the test must turn red, then the code goes back.
- **Await every promise a test starts**: a `userEvent` action, `expect.poll` or `expect.element` that isn't awaited never runs, and the assertion after it passes whatever the code does.
- **Wait for the change before asserting**: an assertion runs only once the page has had its chance to change — after a frame, after a transition, with `expect.poll`.
  - This matters most for an assertion that is already true before anything happens ("it stays", "nothing moves"). When such an assertion runs too early, it passes whether the code works or not.
- **Never wait for what should already be there**: some items hold from the moment the page opens, such as a motion that runs or a state shown first. A test asserts each one straight after the render. A wait for one, in the test or a shared `beforeEach`, passes however late it comes.
  - What the page shows before its script runs is the first state of each client component, which only a real page load shows (`› Which layer`).

## Each layer

- **Both timezones**: every unit and integration project runs once in `UTC` (Vercel) and once in `America/Los_Angeles` (the owner's machine). A date bug usually shows in one of them only.
- **A component test reads the DOM**, focus included, and retries with `expect.poll`.
- **e2e has one spec per spec doc**, and runs at both widths, except where `.claude/rules/project/tests.md` says otherwise.
- **Any console error fails an e2e test.**
- **An e2e test locates by role and visible text**, the way a user finds a control.

## Copy

- **Copy comes from the code**: a test reads a string the page shows from the same constant or content file the page does, so a copy edit doesn't break it. A fixed UI word an item quotes (`.claude/rules/common/specs.md › Content`), such as a section's title, is the exception: the test writes it as the spec does.

## Spec IDs

A page with a spec (`.claude/rules/common/specs.md`) has an ID on every item and a sub-ID on every bullet, one level only (`.claude/rules/common/specs.md › Items and IDs › Sub-IDs`). A test names the items it holds at the start of its title, each by its full ID: its spec's file name without `.md`, a colon and its ID (`home:RL-4`).

Every spec numbers its items from 1, so a short ID (`SEC-1`, `A8`) can stand for an item in several specs. The full ID stands for one, wherever it is written: `it('home:RL-4 home:MO-8 …')`, `test('home:J1 home:J1-1 home:J1-2 …')`, a journey's `test.step('home:A1 …')`.

- **Name the spec** on the test file's first line: `// Spec: design/specs/home.md`. A file that holds items of two specs names both, a line each. Its titles name each item by its full ID, so an ID both specs have (`product-section:A8`, `display-box:A8`) is never in doubt.
- **Write it from the item's text**: the assertions are the outcomes the item states: its counts, caps, order and what is absent. The session reads them off the item, not off the code under test. When an item can't be asserted as written, the session raises the item's words with the owner.
- **Write tests sparingly**: the IDs one scenario can assert together share one test. A test is split only when the layer differs or the scenario needs its own setup.
- **A title names only what the test proves**: for each ID in its title, the test has an assertion that fails when that item breaks. A journey step that only reaches a state names no ID.
- **`npm run check:spec`** (CI) checks every spec and the tests that name its items, and each failure's message says what is wrong. A skipped or commented-out test holds nothing. The tests inside a `describe.skip` would still count, so a `describe.skip` fails the check.
- **`npm run check:spec -- --list <page>`** prints the page's items, each with where it stands (held, pending, removing, bug) and the tests holding it. CI writes the same list for every spec into the job summary.
